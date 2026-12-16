# GOOGLE OAUTH 2.0 STAGING SETUP GUIDE
**Platform**: Creator Promotions & Collaboration Platform  
**Target**: Google Cloud Console & Supabase Authentication  

---

## 1. Overview

The platform supports 1-click **Continue with Google** for both Creators and Campaign Publishers.

To avoid authentication conflicts and consent screen errors, the staging environment should utilize its own Google Cloud OAuth 2.0 Client configured with the staging Supabase callback URL.

---

## 2. Step 1: Create or Select Google Cloud Project

1. Open the [Google Cloud Console](https://console.cloud.google.com).
2. Click the project dropdown in the top bar and select **New Project**.
3. Enter Project Name: `Creator Promotions Staging`
4. Click **Create**.

---

## 3. Step 2: Configure OAuth Consent Screen

1. In the left navigation menu, navigate to **APIs & Services $\to$ OAuth consent screen**.
2. Select **User Type**: **External** (allows any Google account to sign in).
3. Click **Create**.
4. Fill in the required application fields:
   - **App name**: `CreatorCollab Staging`
   - **User support email**: Your support or personal email address.
   - **Developer contact information**: Your email address.
5. Click **Save and Continue**.
6. **Scopes**: Click **Add or Remove Scopes**. Select:
   - `.../auth/userinfo.email`
   - `.../auth/userinfo.profile`
   - `openid`
7. Click **Update**, then **Save and Continue**.
8. **Test Users**: While in "Testing" mode, add the Google email addresses of your team members and beta testers.
9. Click **Save and Continue**.

---

## 4. Step 3: Create OAuth 2.0 Client Credentials

1. In the left menu, click **Credentials**.
2. Click **+ Create Credentials** at the top $\to$ select **OAuth client ID**.
3. **Application type**: Select **Web application**.
4. **Name**: `CreatorCollab Web Client (Staging)`
5. **Authorized JavaScript origins**:
   Add the following origins (without trailing slashes):
   ```text
   http://localhost:3000
   https://[YOUR-STAGING-PROJECT-ID].supabase.co
   https://staging.yourdomain.com
   https://[YOUR-VERCEL-STAGING-APP].vercel.app
   ```
6. **Authorized redirect URIs**:
   Enter the exact Supabase authentication callback URL:
   ```text
   https://[YOUR-STAGING-PROJECT-ID].supabase.co/auth/v1/callback
   ```
   *(Replace `[YOUR-STAGING-PROJECT-ID]` with your actual Supabase project ID).*
7. Click **Create**.
8. A modal dialog will appear displaying:
   - **Client ID** (e.g. `1234567890-abcdefgh.apps.googleusercontent.com`)
   - **Client Secret** (e.g. `GOCSPX-abc123xyz456`)
   Copy both values securely.

---

## 5. Step 4: Enable Google Provider in Supabase

1. Open your staging project on [https://supabase.com/dashboard](https://supabase.com/dashboard).
2. In the left sidebar, click on **Authentication $\to$ Providers**.
3. Locate **Google** in the list and expand it.
4. Toggle **Enable Google provider** to **ON**.
5. Paste your copied credentials:
   - **Client ID**: Paste your Google Client ID.
   - **Client Secret**: Paste your Google Client Secret.
6. Click **Save**.

---

## 6. Step 5: Verification & Testing in Staging

1. Navigate to your staging login URL: `https://[STAGING-URL]/creator/login`.
2. Click the **Continue with Google** button.
3. Verify that the Google account picker opens with the app name `CreatorCollab Staging`.
4. Select your account and complete login.
5. You should be redirected directly to `/creator/dashboard` with your Google name and avatar populated.
6. Check Supabase Dashboard $\to$ **Authentication $\to$ Users** to confirm the user account has been registered.
