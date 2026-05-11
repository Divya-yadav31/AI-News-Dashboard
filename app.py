from flask import Flask, request
from flask_cors import CORS
import requests
import os
import json
import re
from dotenv import load_dotenv
from flask_sqlalchemy import SQLAlchemy
from openai import OpenAI

#  LOAD ENV 
load_dotenv()

#  APP
app = Flask(__name__)
CORS(app)

# DATABASE 
app.config["SQLALCHEMY_DATABASE_URI"] = "sqlite:///news.db"
app.config["SQLALCHEMY_TRACK_MODIFICATIONS"] = False
db = SQLAlchemy(app)

#  API KEYS 
NEWS_API_KEY = os.getenv("NEWS_API_KEY")
GROQ_API_KEY = os.getenv("GROQ_API_KEY")

if not GROQ_API_KEY:
    raise Exception("GROQ_API_KEY missing")

client = OpenAI(
    api_key=GROQ_API_KEY,
    base_url="https://api.groq.com/openai/v1"
)

#  MODEL 
class Article(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    title = db.Column(db.String(500), unique=True)
    description = db.Column(db.Text)

    summary = db.Column(db.Text)
    sentiment = db.Column(db.String(50))
    insights = db.Column(db.Text)

    image_url = db.Column(db.Text)
    link = db.Column(db.Text)
    source = db.Column(db.String(200))
    category = db.Column(db.String(200))

with app.app_context():
    db.create_all()

# RULE BASED SENTIMENT ANALYSIS
def keyword_sentiment(text):

    if not text:
        return "Neutral"

    text = text.lower()

    positive_words = [
        "growth","win","profit","success","rise","record","surge",
        "boost","gain","milestone","award","expand","recovery",
        "breakthrough","strong","improve"
    ]

    negative_words = [
        "crash","loss","war","death","decline","fall","drop",
        "inflation","fraud","scam","attack","protest","fired",
        "bankrupt","recession","killed","violence","layoff",
        "lawsuit","charges","investigation","crisis"
    ]

    score = 0

    for w in positive_words:
        if w in text:
            score += 1

    for w in negative_words:
        if w in text:
            score -= 1

    if score > 0:
        return "Positive"
    elif score < 0:
        return "Negative"
    else:
        return "Neutral"

#  AI ANALYSIS 
def analyze_news(text):

    if not text:
        text = "No description available"

    prompt = f"""
You are a strict news analysis AI.

Return ONLY valid JSON.

Rules:
- sentiment MUST be: Positive, Negative, or Neutral
- summary = 1-2 lines
- insights = 3 bullet points
- Avoid defaulting to Neutral unless truly balanced

TEXT:
{text}

FORMAT:
{{
  "summary": "",
  "sentiment": "",
  "insights": ["", "", ""]
}}
"""

    try:
        response = client.chat.completions.create(
            model="llama3-8b-8192",
            messages=[
                {"role": "system", "content": "Return ONLY valid JSON."},
                {"role": "user", "content": prompt}
            ],
            temperature=0.6,
            max_tokens=300
        )

        content = response.choices[0].message.content.strip()

        match = re.search(r"\{[\s\S]*\}", content)
        if not match:
            raise ValueError("No JSON found")

        data = json.loads(match.group(0))

        ai_sentiment = data.get("sentiment", "Neutral")

        if ai_sentiment not in ["Positive", "Negative", "Neutral"]:
            ai_sentiment = "Neutral"

        rule_sentiment = keyword_sentiment(text)

        #  FINAL HYBRID LOGIC FOR SENITMENT
        if ai_sentiment == "Neutral":
            sentiment = rule_sentiment
        else:
            sentiment = ai_sentiment

        return {
            "summary": data.get("summary", text[:150]),
            "sentiment": sentiment,
            "insights": data.get("insights", [
                "Key development ongoing",
                "Market impact expected",
                "More updates coming"
            ])
        }

    except Exception as e:
        print("AI ERROR:", e)

        return {
            "summary": text[:150],
            "sentiment": keyword_sentiment(text),
            "insights": [
                "Fallback analysis used",
                "AI parsing failed",
                "Check model response"
            ]
        }

#  SAVE ARTICLES 
def save_articles(news_list):

    for item in news_list:

        title = (item.get("title") or "").strip()
        if not title:
            continue

        if Article.query.filter_by(title=title).first():
            continue

        description = item.get("description") or ""

        text = " ".join([
            title or "",
            description or "",
            item.get("content") or ""
        ]).strip()

        ai = analyze_news(text)

        article = Article(
            title=title,
            description=description,
            summary=ai["summary"],
            sentiment=ai["sentiment"],
            insights=json.dumps(ai["insights"]),
            image_url=item.get("image_url") or item.get("image") or "",
            link=item.get("link") or item.get("url") or "",
            source=item.get("source_name") or "Unknown",
            category=str(item.get("category") or "")
        )

        db.session.add(article)

    db.session.commit()

#  FETCH AND PROCESSES NEWS 
@app.route("/news")
def get_news():

    categories = ["top", "technology", "business", "sports"]

    existing_titles = {a.title for a in Article.query.all()}

    total_new = 0

    for cat in categories:

        url = f"https://newsdata.io/api/1/news?apikey={NEWS_API_KEY}&language=en&category={cat}&size=10"

        try:
            res = requests.get(url, timeout=20)
            data = res.json()

            articles = data.get("results", [])

            new_articles = [
                a for a in articles
                if a.get("title") not in existing_titles
            ]

            save_articles(new_articles)
            total_new += len(new_articles)

        except Exception as e:
            print("NEWS ERROR:", e)

    return {"message": "News fetched", "total_new": total_new}

#  ARTICLES 
@app.route("/articles")
def get_articles():

    page = request.args.get("page", 1, type=int)
    per_page = 10

    pagination = Article.query.order_by(
        Article.id.desc()
    ).paginate(
        page=page,
        per_page=per_page,
        error_out=False
    )

    results = []

    for a in pagination.items:

        try:
            insights = json.loads(a.insights)
        except:
            insights = []

        results.append({
            "title": a.title,
            "description": a.description,
            "summary": a.summary,
            "sentiment": a.sentiment,
            "insights": insights,
            "image_url": a.image_url,
            "link": a.link,
            "source": a.source,
            "category": a.category
        })

    return {
        "results": results,
        "pagination": {
            "page": page,
            "pages": pagination.pages,
            "total": pagination.total
        }
    }

@app.route("/stats")
def stats():

    total = Article.query.count()
    positive = Article.query.filter_by(sentiment="Positive").count()
    negative = Article.query.filter_by(sentiment="Negative").count()
    neutral = Article.query.filter_by(sentiment="Neutral").count()

    return {
        "total": total,
        "positive": positive,
        "negative": negative,
        "neutral": neutral
    }

#  SEARCH 
@app.route("/search")
def search():

    q = request.args.get("q", "")

    data = Article.query.filter(
        Article.title.ilike(f"%{q}%")
    ).all()

    return {
        "results": [
            {
                "title": a.title,
                "summary": a.summary,
                "sentiment": a.sentiment
            }
            for a in data
        ]
    }

#  HOME 
@app.route("/")
def home():
    return {"message": "AI News API Running"}

#  RUN 
if __name__ == "__main__":
    app.run(debug=True)