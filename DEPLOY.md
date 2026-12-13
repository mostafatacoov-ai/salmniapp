# Deploying Salimni to Hostinger

Salimni is **one Node.js application** (Next.js). Website, portals and API are deployed together
as a single Hostinger *Node.js Web App*. It needs a plan with Node.js apps (Business or Cloud web hosting).

## 1. Prepare the database (MongoDB Atlas)

1. In MongoDB Atlas, open your cluster and choose **Connect → Drivers**, then copy the connection string.
   Replace `<password>` with the database user's password.
2. **Network Access → Add IP Address → Allow access from anywhere (`0.0.0.0/0`)**.
   Hostinger's outgoing IP address is not fixed, so Atlas must accept connections from any address.
   The database user's password still protects the database, so use a strong one.
3. Salimni stores its data in a database called `salimni` (set by `MONGODB_DB`). It does not read
   or change other databases in the same cluster.

## 2. Create a session secret

Any random text of at least 32 characters. To generate one:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"
```

Keep it private. Changing it later signs everyone out.

## 3. Create the app in hPanel

**Option A: upload a zip**

1. On your computer, in this folder: `npm install` (once), then `npm run package`.
   This creates `dist/salimni-deploy.zip`, which contains the source code only, without node_modules, the build or any `.env` file.
2. hPanel → **Websites → Add website → Node.js Apps → Upload your website files**. Choose the zip and pick the domain
   (or a subdomain such as `app.yourdomain.com`).

**Option B: GitHub (updates deploy automatically on every push)**

1. Push this folder to a GitHub repository. It must be the repository root, with `package.json` at the top.
2. hPanel → **Websites → Add website → Node.js Apps → Import Git repository**, then choose the repository and the `main` branch.

**Build settings** (usually detected automatically):

| Setting | Value |
| --- | --- |
| Framework | Next.js |
| Node.js version | 22 (20 also works) |
| Root directory | `./` |
| Build command | `npm run build` |
| Output directory | `.next` |
| Package manager | npm |

**Environment variables:** add these before the first deploy. If you add them later, redeploy afterwards.

| Name | Value |
| --- | --- |
| `MONGODB_URI` | your Atlas connection string |
| `MONGODB_DB` | `salimni` |
| `AUTH_SECRET` | the secret from step 2 |

Click **Deploy** and wait for the build to finish (1–3 minutes).

## 4. Check and set up

1. Make sure the domain has **SSL** enabled (hPanel → Security → SSL). Logins only work over `https://`.
2. Open `https://YOUR-DOMAIN/api/health`. You should see:
   ```json
   {"app":"ok","database":"ok","authSecret":"set"}
   ```
   - `database: error ...` means the connection string or Atlas Network Access (step 1) needs fixing.
   - `authSecret: MISSING` means `AUTH_SECRET` is missing or shorter than 32 characters.
   After changing variables in hPanel, redeploy or restart the app.
3. Open `https://YOUR-DOMAIN/ar/setup` and create the **first admin account**. This page only works once.
4. Sign in, then go to **Settings** and fill in the fee %, the payment instructions clients will see (bank account, InstaPay…),
   and the support phone and email.
5. Add advisors and contractors under **Users**. Clients can sign up themselves (you can turn this off in Settings),
   or you can add them.

## Updating later

- Zip: run `npm run package` again and upload the new zip in hPanel (Deployments → Upload).
- GitHub: push to the branch, and Hostinger rebuilds automatically.

Data in MongoDB is not affected by redeploys.

## Troubleshooting

| Symptom | Fix |
| --- | --- |
| Build fails | Open the build log in hPanel. Make sure `package-lock.json` was uploaded and Node.js is 20 or newer. |
| 503 / app not starting | Check that the environment variables are set, then redeploy. Look at the runtime logs in hPanel. |
| Login returns you to the login page | The site must be opened over `https://` (enable SSL). Session cookies are HTTPS-only. |
| `/ar/setup` says setup is complete, but you can't sign in | An admin already exists. Run `npm run create-admin` on your computer, with the same `MONGODB_URI` in `.env`, to reset an admin password. |
| Photos fail to upload | Each photo must be under 10 MB (they are compressed automatically) and a report can hold up to 8 photos. A contract PDF must be under 20 MB. |
