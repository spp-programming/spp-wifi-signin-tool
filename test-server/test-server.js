"use strict"
import express from "express"
const app = express()
const port = 3000

app.get("/", (req, res) => {
    res.send("Hello World!")
})

app.post("/login", (req, res) => {
    res.redirect(req.query.continue_url)
    //res.send("a")
})

app.listen(port, () => {
    console.log(`test-server listening on port ${port}`)
})