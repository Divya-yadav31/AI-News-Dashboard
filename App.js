import axios from "axios"
import { useEffect, useState } from "react"

import {
  FaNewspaper,
  FaSearch,
  FaSync,
  FaSmile,
  FaFrown,
  FaMinusCircle,
  FaMoon,
  FaSun
} from "react-icons/fa"

import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  ResponsiveContainer
} from "recharts"

import { motion } from "framer-motion"

function App() {

  const [articles, setArticles] = useState([])
  const [loading, setLoading] = useState(true)

  const [search, setSearch] = useState("")
  const [filter, setFilter] = useState("All")

  const [darkMode, setDarkMode] = useState(true)

  const [page, setPage] = useState(1)
  const [hasMore, setHasMore] = useState(true)

  
  const [stats, setStats] = useState({
    total: 0,
    positive: 0,
    negative: 0,
    neutral: 0
  })

  //  FETCH ARTICLES 
  const fetchArticles = async (pageNumber = 1) => {
    setLoading(true)
    try {
      const res = await axios.get(
        `http://127.0.0.1:5000/articles?page=${pageNumber}`
      )

      setArticles(res.data.results || [])

      const totalPages = res.data.pagination.pages
      setHasMore(pageNumber < totalPages)

    } catch (err) {
      console.log(err)
    }
    setLoading(false)
  }

  //  FETCH GLOBAL STATS 
  const fetchStats = async () => {
    try {
      const res = await axios.get("http://127.0.0.1:5000/stats")
      setStats(res.data)
    } catch (err) {
      console.log(err)
    }
  }

  //  INIT 
  useEffect(() => {
    fetchArticles(page)
  }, [page])

  useEffect(() => {
    fetchStats()
  }, [])

  const refreshArticles = () => {
    setPage(1)
    fetchArticles(1)
    fetchStats()
  }

  // ---------------- FILTER ----------------
  const filteredArticles = articles.filter((item) => {
    const matchesSearch =
      item.title?.toLowerCase().includes(search.toLowerCase())

    const matchesFilter =
      filter === "All" || item.sentiment === filter

    return matchesSearch && matchesFilter
  })

  const chartData = [
    { name: "Positive", value: stats.positive },
    { name: "Negative", value: stats.negative },
    { name: "Neutral", value: stats.neutral }
  ]

  const COLORS = ["#22c55e", "#ef4444", "#facc15"]

  const SkeletonCard = () => (
    <div className="animate-pulse bg-slate-800 p-5 rounded-2xl h-64"></div>
  )

  return (
    <div className={`${darkMode ? "bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 text-white" : "bg-gray-100 text-black"} min-h-screen`}>

      {/* NAVBAR */}
      <div className="sticky top-0 z-50 backdrop-blur-xl bg-white/10 border-b border-white/10 flex flex-col lg:flex-row justify-between items-center p-5 gap-4">

        <h1 className="text-2xl font-bold flex items-center gap-2">
          <FaNewspaper className="text-blue-400" />
          AI News Dashboard
        </h1>

        <div className="flex gap-3 w-full lg:w-auto">

          <div className="flex items-center bg-white/10 px-4 py-2 rounded-xl w-full lg:w-96 border border-white/10">
            <FaSearch className="text-gray-300" />
            <input
              className="bg-transparent outline-none ml-3 w-full"
              placeholder="Search news..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <button
            onClick={refreshArticles}
            className="bg-blue-600 hover:bg-blue-700 px-4 py-2 rounded-xl"
          >
            <FaSync />
          </button>

          <button
            onClick={() => setDarkMode(!darkMode)}
            className="bg-white/10 px-4 py-2 rounded-xl border border-white/10"
          >
            {darkMode ? <FaSun /> : <FaMoon />}
          </button>

        </div>
      </div>

      {/* STATS (GLOBAL - FIXED) */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-5 p-6">

        {[{
          title: "Total",
          value: stats.total,
          color: "from-blue-500 to-blue-700"
        }, {
          title: "Positive",
          value: stats.positive,
          color: "from-green-500 to-green-700",
          icon: <FaSmile />
        }, {
          title: "Negative",
          value: stats.negative,
          color: "from-red-500 to-red-700",
          icon: <FaFrown />
        }, {
          title: "Neutral",
          value: stats.neutral,
          color: "from-yellow-500 to-yellow-600",
          icon: <FaMinusCircle />
        }].map((s, i) => (
          <motion.div
            key={i}
            whileHover={{ scale: 1.05 }}
            className={`p-6 rounded-2xl bg-gradient-to-r ${s.color} shadow-xl`}
          >
            <div className="flex items-center gap-2">
              {s.icon}
              <p className="font-semibold">{s.title}</p>
            </div>
            <h2 className="text-3xl font-bold mt-3">{s.value}</h2>
          </motion.div>
        ))}

      </div>

      {/* FILTERS */}
      <div className="flex gap-3 px-6 flex-wrap">
        {["All", "Positive", "Negative", "Neutral"].map(btn => (
          <button
            key={btn}
            onClick={() => setFilter(btn)}
            className={`px-5 py-2 rounded-xl transition-all
              ${filter === btn
                ? "bg-blue-600"
                : "bg-white/10 hover:bg-white/20"
              }`}
          >
            {btn}
          </button>
        ))}
      </div>

      {/* CHART */}
      <div className="m-6 p-6 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-xl">
        <h2 className="text-xl font-bold mb-4">Sentiment Analytics</h2>

        <ResponsiveContainer width="100%" height={300}>
          <PieChart>
            <Pie data={chartData} dataKey="value" outerRadius={110} label>
              {chartData.map((_, i) => (
                <Cell key={i} fill={COLORS[i]} />
              ))}
            </Pie>
            <Tooltip />
          </PieChart>
        </ResponsiveContainer>
      </div>

      {/* NEWS */}
      <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-6 p-6">

        {loading ? (
          Array.from({ length: 6 }).map((_, i) => (
            <SkeletonCard key={i} />
          ))
        ) : filteredArticles.length === 0 ? (
          <p>No articles found</p>
        ) : (
          filteredArticles.map((item, i) => (
            <motion.div
              key={i}
              whileHover={{ scale: 1.03 }}
              className="bg-white/5 border border-white/10 backdrop-blur-xl rounded-2xl overflow-hidden shadow-xl"
            >

              {item.image_url && (
                <img
                  src={item.image_url}
                  alt={item.title || "news"}
                  className="h-48 w-full object-cover"
                />
              )}

              <div className="p-5">

                <span className={`px-3 py-1 text-xs rounded-full
                  ${item.sentiment === "Positive" ? "bg-green-600" :
                    item.sentiment === "Negative" ? "bg-red-600" :
                      "bg-yellow-500 text-black"}`}>
                  {item.sentiment}
                </span>

                <h2 className="text-lg font-bold mt-3">
                  {item.title}
                </h2>

                <p className="text-sm text-gray-400 mt-2">
                  {item.summary}
                </p>

                <a
                  href={item.link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-block mt-4 bg-blue-600 px-4 py-2 rounded-xl"
                >
                  Read More
                </a>

              </div>
            </motion.div>
          ))
        )}

      </div>

      {/* PAGINATION */}
      <div className="flex justify-center items-center gap-4 pb-10">

        <button
          onClick={() => setPage(p => Math.max(p - 1, 1))}
          disabled={page === 1}
          className="px-6 py-3 bg-white/10 rounded-xl disabled:opacity-40"
        >
          Previous
        </button>

        <span className="font-bold">Page {page}</span>

        <button
          onClick={() => setPage(p => p + 1)}
          disabled={!hasMore}
          className="px-6 py-3 bg-blue-600 rounded-xl disabled:opacity-40"
        >
          Next
        </button>

      </div>

      <div className="text-center p-6 text-gray-400">
        Built with React + AI News API
      </div>

    </div>
  )
}

export default App