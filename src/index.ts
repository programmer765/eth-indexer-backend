import express from "express"
import { HDNodeWallet, Wallet } from "ethers"
import { mnemonicToSeedSync } from "bip39"
import { MNEUMONICS } from "./config"
import cors from "cors"
import prisma from "./prisma/client"
import dotenv from "dotenv";
dotenv.config();
console.log(process.env.DATABASE_URL)
const app = express()
const port = 3000
const seed = mnemonicToSeedSync(MNEUMONICS)

app.use(express.json())
app.use(express.urlencoded({ extended: true }))
// app.use(cors())

app.post("/signup", async (req, res) => {
  try {
    
    const { username, password } = req.body
    console.log(`Received signup request with username: ${username} and password: ${password}`)
  
    // const userId = 1;
  
    const newUser = await prisma.user.create({
      data: {
        username: username,
        password: password,
      }
    })
  
    console.log(newUser)
    const userId = newUser.id
  
    const hdNode = HDNodeWallet.fromSeed(seed)
    const child = hdNode.derivePath(`m/44'/60'/${userId}'/0`)
  
    await prisma.user.update({
      where: { id: userId },
      data: {
        depositAddress: child.address,
        privateKey: child.privateKey
      }
    })
  
    // console.log(child.privateKey)
    // console.log(child.address)
  
    res.send("Signup successful!")

  }
  catch (error) {
    console.error("Error during signup:", error)
    res.status(500).send("An error occurred during signup.")
  }
})

app.get("/depositAddress/:userId", async (req, res) => {
  try {
    const { userId } = req.params
    console.log(`Received request for deposit address with user ID: ${userId}`)
  
    const user = await prisma.user.findUnique({
      where: { id: parseInt(userId) },
      select: { depositAddress: true }
    })

    if(!user) {
      throw new Error(`User with ID ${userId} not found`)
    }
  
    res.send(`Deposit address for user ${userId} is ${user.depositAddress}`)
  }
  catch (error) {
    console.error("Error fetching deposit address:", error)
    res.status(500).send("An error occurred while fetching the deposit address.")
  }
})

app.get("/", (req, res) => {
  res.send("Hello World!")
})

app.listen(port, () => {
  console.log(`App is listening at ${port}`)
})
