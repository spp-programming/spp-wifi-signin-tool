"use strict"
import chalk from "chalk"
import { deletePassword, getPassword, setPassword } from "cross-keychain"
import fetchCookie from "fetch-cookie"
import isInteractive from "is-interactive"
import minimistLite from "minimist-lite"
import { read } from "read"
const commandArguments = minimistLite(process.argv.slice(2))
const portalPage = "http://connectivitycheck.gstatic.com/generate_204"
const fetchWithCookies = fetchCookie(fetch)
console.log(commandArguments)

const settings = {
    saveCredentials: false,
    loadCredentials: false,
    clearCredentials: false,
    userAgent: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/146.0.0.0 Safari/537.36 (compatible; spp-wifi-signin-tool/1.0)"
}

let username = ""
let password = ""

function helpText() {
    console.log(chalk.bold(`${chalk.greenBright("spp-wifi-signin-tool")}: A tool to sign into Remote_Marauder without using a web browser`))
    console.log(chalk.bold(`Usage: ${chalk.reset("<node/deno/bun>")} signin-tool.js ${chalk.bold.magenta("[-h] [--help] [--save-credentials] [--load-credentials] [--user-agent <My-awesome-user-agent/1.0>]")}`))
    console.log(chalk.bold("\nOptions:"))
    console.log(`    ${chalk.bold.magenta("-h, --help")}: Display this message`)
    console.log(`    ${chalk.bold.magenta("--save-credentials")}: Save my credentials on this device, so you don't have to enter them again later. Use --load-credentials to load them.`)
    console.log(`    ${chalk.bold.magenta("--load-credentials")}: Load the previously saved credentials on this device. `)
    console.log(`    ${chalk.bold.magenta("--clear-credentials")}: Remove previously saved credentials from this device`)
    console.log(`    ${chalk.bold.magenta("--user-agent")}: Use a specific User-Agent string, instead of the default one`)
}

if (commandArguments["help"] === true || commandArguments["h"] === true) {
    helpText()
    process.exit(0)
}

if (commandArguments["_"].length !== 0) {
    console.error(chalk.bold.redBright(`Syntax error! Options without the dashed prefix are not supported: ${chalk.magentaBright(commandArguments["_"])}`))
    helpText()
    process.exit(1)
}

Object.keys(commandArguments).forEach(argument => {
    if ([ "h", "help", "save-credentials", "load-credentials", "clear-credentials" ].includes(argument)) {
        if (typeof commandArguments[argument] !== "boolean") {
            console.error(chalk.bold.redBright(`Syntax error! ${chalk.magentaBright(argument)} doesn't support setting a value`))
            helpText()
            process.exit(1)
        }
    }
    if ([ "_", "h", "help", "save-credentials", "load-credentials", "clear-credentials", "user-agent" ].includes(argument)) {
        return
    }
    console.error(chalk.bold.redBright(`Syntax error! Unknown option: ${chalk.magentaBright(argument)}`))
    helpText()
    process.exit(1)
})

if (commandArguments["save-credentials"] === true) {
    settings.saveCredentials = true
}

if (commandArguments["load-credentials"] === true) {
    settings.loadCredentials = true
}

if (commandArguments["clear-credentials"] === true) {
    settings.clearCredentials = true
}

if (typeof commandArguments["user-agent"] === "string") {
    if (commandArguments["user-agent"].trim() !== "") {
        settings.userAgent = commandArguments["user-agent"]
        console.log(chalk.bold.greenBright("✅ Custom User-Agent header is set"))
    } else {
        console.error(chalk.bold.redBright(`Syntax error! Value of ${chalk.magentaBright("--user-agent")} appears to be blank`))
        helpText()
        process.exit(1)
    }
} else {
    if (commandArguments["user-agent"] !== undefined) {
        console.error(chalk.bold.redBright(`Syntax error! Value of ${chalk.magentaBright("--user-agent")} is not a string`))
        helpText()
        process.exit(1)
    }
}

if (settings.saveCredentials === true && settings.loadCredentials === true && settings.clearCredentials === true) {
    console.error(chalk.bold.redBright(`Syntax error! ${chalk.magentaBright("--save-credentials")}, ${chalk.magentaBright("--load-credentials")} and ${chalk.magentaBright("--clear-credentials")} can't be used together`))
    helpText()
    process.exit(1)
}

if (settings.saveCredentials === true && settings.loadCredentials === true) {
    console.error(chalk.bold.redBright(`Syntax error! ${chalk.magentaBright("--save-credentials")} and ${chalk.magentaBright("--load-credentials")} can't be used together`))
    helpText()
    process.exit(1)
}

if (settings.saveCredentials === true && settings.clearCredentials === true) {
    console.error(chalk.bold.redBright(`Syntax error! ${chalk.magentaBright("--save-credentials")} and ${chalk.magentaBright("--clear-credentials")} can't be used together`))
    helpText()
    process.exit(1)
}

if (settings.loadCredentials === true && settings.clearCredentials === true) {
    console.error(chalk.bold.redBright(`Syntax error! ${chalk.magentaBright("--load-credentials")} and ${chalk.magentaBright("--clear-credentials")} can't be used together`))
    helpText()
    process.exit(1)
}

if (isInteractive() === false && settings.loadCredentials === false) {
    throw Error("Not running in an interactive (non dumb) shell. For automation, using \"--load-credentials\" will bypass this check.")
}

console.log(chalk.bold.blueBright(`Welcome to ${chalk.redBright("spp-wifi-signin-tool")}!`))

if (settings.saveCredentials === true) {
    console.log(chalk.bold.yellowBright(`💾 Credential saving enabled! ${chalk.redBright("Do not use this option on public or shared devices unless you want your password stolen.")}`))
}

if (settings.loadCredentials === true) {
    console.log(chalk.bold.yellowBright("💾 Loading saved credentials..."))
    const passwordBlob = await getPassword("spp-wifi-signin-tool", "dummy-username")
    if (passwordBlob !== null) {
        let passwordData
        try {
            passwordData = JSON.parse(passwordBlob)
        } catch (error) {
            throw Error("Unable to load saved credentials. Try clearing them or saving new ones.")
        }
        if (Object.keys(passwordData).length !== 2) {
            throw Error("Invalid number of items in saved credentials")
        }
        if (typeof passwordData.username !== "string") {
            throw Error("Saved username is not a string")
        }
        if (passwordData.username.trim() === "") {
            throw Error("Saved username is empty")
        }
        if (typeof passwordData.password !== "string") {
            throw Error("Saved password is not a string")
        }
        if (passwordData.password.trim() === "") {
            throw Error("Saved password is empty")
        }
        username = passwordData.username
        password = passwordData.password
        console.log(chalk.bold.greenBright("✅ Loaded saved credentials successfully!"))
        console.log(chalk.bold.yellowBright(`💁 Logging in as ${chalk.magentaBright(passwordData.username)}.`))
    } else {
        throw Error("Unable to load saved credentials. Try clearing them or saving new ones.")
    }
}

if (settings.clearCredentials === true) {
    console.log(chalk.bold.yellowBright("🗑️ Clearing saved credentials..."))
    try {
       await deletePassword("spp-wifi-signin-tool", "dummy-username") 
    } catch (error) {
        if (error.message === "Password not found") {
            console.log(chalk.bold.greenBright("✅ Saved credentials were not found."))
            process.exit(0)
        }
        throw error
    }
    console.log(chalk.bold.greenBright("✅ Cleared saved credentials successfully!"))
    process.exit(0)
}

console.log(chalk.bold.greenBright(`Trying to fetch ${chalk.underline.magentaBright(portalPage)}...`))
const portalRequest = await fetchWithCookies(portalPage, { redirect: "follow", headers: { "User-Agent": settings.userAgent } })
const targetUrl = new URL(portalRequest.url)

if (portalRequest.status === 204) {
    console.log(chalk.bold.greenBright("✅ Looks like you're already connected! (got 204 response code)"))
} else {
    console.log(chalk.bold.yellowBright("🔀 Captive Portal detected!"))
    console.log(chalk.bold.yellowBright(`🎯 The target URL appears to be ${chalk.underline.magentaBright(portalRequest.url)}`))
    const signinUrlSearchParams = new URLSearchParams()
    signinUrlSearchParams.append("continue_url", portalPage)
    const signinUrl = new URL(`login?${signinUrlSearchParams}`, targetUrl)
    console.log(chalk.bold.yellowBright(`🔐 The (constructed) sign in URL is ${chalk.underline.magentaBright(signinUrl)}\n`))
    if (targetUrl.protocol !== "https:" || targetUrl.hostname !== "na.network-auth.com") {
        throw Error("Invalid target URL! For your security, the hostname needs to be \"na.network-auth.com\" and is using HTTPS.")
    }
    while (true) {
        if (username !== "") {
            break
        }
        username = await read({ prompt: "💁 Enter your username:" })
        if (username.trim() !== "") {
            break
        }
        console.error(chalk.bold.redBright("⚠️ Please enter a username."))
    }
    while (true) {
        if (password !== "") {
            break
        }
        password = await read({ prompt: "🔑 Enter your password:", silent: true, replace: "*" })
        if (password.trim() !== "") {
            break
        }
        console.error(chalk.bold.redBright("⚠️ Please enter a password."))
    }
    if (settings.saveCredentials === true) {
        console.log(chalk.bold.yellowBright("💾 Saving your credentials..."))
        await setPassword("spp-wifi-signin-tool", "dummy-username", JSON.stringify({username: username, password: password}))
        console.log(chalk.bold.greenBright("✅ Your credentials have been saved successfully!"))
    }
    const formData = new FormData()
    formData.append("utf8", "✓")
    formData.append("email", username)
    formData.append("password", password)
    console.log(chalk.bold.yellowBright("Attempting to sign in..."))
    const signinRequest = await fetchWithCookies(signinUrl, { method: "POST", redirect: "follow", headers: { "User-Agent": settings.userAgent }, body: formData })
    if (signinRequest.status !== 204) {
        throw Error(`Sign in was not successful. Response code was ${signinRequest.status}, expected 204`)
    }
    console.log(chalk.bold.greenBright("✅ Sign in successful! You should now be connected to the internet."))
}