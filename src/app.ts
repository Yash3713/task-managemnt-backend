// entry file for express
// all express related logic 

import express from 'express'
import cors from 'cors'
import cookieParser from 'cookie-parser'
import { errorHandler } from './middlewares/errorHandler'
import { notFound } from './middlewares/notFound'
import { apiRouter } from './routes'

export function createApp(){

    const app = express()
    
    app.use(express.json()) 
    app.use(cors())

    app.use(express.urlencoded({extended:true}))
    app.use(cookieParser())

    app.use("/api",apiRouter)
   
    app.use(notFound)
     app.use(errorHandler)
    return app
}
