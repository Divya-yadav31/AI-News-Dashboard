# AI-Powered News Intelligence Platform

## Overview

This project is an AI-powered news intelligence dashboard that fetches real-time news articles, processes them using artificial intelligence, and displays actionable insights through an interactive web application.

The system integrates external APIs, AI-powered sentiment analysis, article summarization, and insight extraction to provide a complete end-to-end news analytics platform.

## Features

- Real-time news fetching using NewsData.io API  
- AI-generated article summaries  
- Sentiment analysis (Positive, Negative, Neutral)  
- Key insight extraction  
- Search functionality  
- Sentiment-based filtering  
- Pagination support  
- Interactive sentiment analytics dashboard  
- Responsive modern UI  
- SQLite database integration  
- Duplicate article prevention  

## Technology Stack

### Frontend
- React.js  
- Tailwind CSS  
- Axios  
- Recharts  
- Framer Motion  

### Backend
- Flask  
- Flask SQLAlchemy  
- SQLite  
- Groq API (Llama3)  

## Project Structure
backend/
│
├── app.py
├── news.db
├── .env

frontend/
│
├── src/
├── public/
├── package.json

README.md

---

## Installation & Setup

## Backend Setup

```bash
cd backend
pip install -r requirements.txt
python app.py

## Frontend Setup

cd frontend
npm install
npm start

## Environment Variables

Create a ".env" file inside the backend folder:

NEWS_API_KEY=your_api_key
GROQ_API_KEY=your_api_key


---

## API Endpoints

Endpoint | Description
/news    | Fetch latest news articles
/articles| Retrieve stored articles
/stats   | Sentiment analytics statistics
/search  | Search news articles


### AI Features

-AI-generated article summarization
-Sentiment classification
-Key insight extraction
-Hybrid AI + rule-based sentiment analysis
---

## Future Improvements

-Improved NLP sentiment accuracy
-User authentication system
-Cloud deployment
-Real-time streaming update
-Personalized news recommendations

## Screenshots

Project screenshots are included in the screenshots folder.

# AUTHOR
- Divya Yadav