# test-server
The test-server is used as a sanity check for the main signin-tool. It implements only the bare minimum functionality needed for signin-tool to report a successful sign in. The `/login` endpoint does not implement any validation of the form data, it just blindly redirects to the URL specified in the `continue_url` query parameter.

## Usage
You will need to invert the captive portal check in `signin-tool.js`:
```javascript
if (portalRequest.status === 204) {
    console.log(chalk.bold.greenBright("✅ Looks like you're already connected! (got 204 response code)"))
```
it should look like this afterwards:
```javascript
if (portalRequest.status !== 204) {
    console.log(chalk.bold.greenBright("✅ Looks like you're already connected! (got 204 response code)"))
```
You will also need to remove this line:
```javascript
const signinUrl = new URL(`login?${signinUrlSearchParams}`, targetUrl)
```
and replace it with:
```javascript
const signinUrl = `http://localhost:3000/login?${signinUrlSearchParams}`
```
You will also need to comment out the `throw` statement that looks like this:
```javascript
if (targetUrl.protocol !== "https:" || targetUrl.hostname !== "na.network-auth.com") {
    throw Error("Invalid target URL! For your security, the hostname needs to be \"na.network-auth.com\" and is using HTTPS.")
}
```
It should look like this afterwards:
```javascript
if (targetUrl.protocol !== "https:" || targetUrl.hostname !== "na.network-auth.com") {
    //throw Error("Invalid target URL! For your security, the hostname needs to be \"na.network-auth.com\" and is using HTTPS.")
}
```
After you do those things, you can run the test-server using `npm start`.