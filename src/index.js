import dotenv from "dotenv"
import connectDB from "./db/index.js"
import {app,httpServer} from "./app.js"

const port = process.env.PORT || 8000;
dotenv.config({
    path:"./.env"
    // path:"./.env.test"
});

connectDB()
.then(()=>{
    httpServer.on("error",(err)=>{
        console.error('Mongoose Connection Error:',err);
    })
    httpServer.listen(port,()=>{
        console.log(`server is running at port ${port}`);
    })
}).catch((err)=>{
    console.log("MONGO DB connection failed !!! ",err);
})