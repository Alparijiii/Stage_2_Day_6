import cors from 'cors'

const corsMiddleware = cors({
    origin: "http://localhost:4000",
    credentials: true,
    allowedHeaders: "GET",
})