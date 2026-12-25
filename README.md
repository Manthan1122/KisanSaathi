# KisanSaathi 🌾

**A digital farming assistant that brings weather, soil information, crop planning, mandi tools, crop-health support, and farmer authentication into one easy-to-use dashboard.**

## About the Project

KisanSaathi is a web application created to help Indian farmers access useful agricultural information from a single platform. It provides a simple dashboard for monitoring weather and location-based information, understanding soil health, planning crop activities, exploring digital mandi features, and asking basic farming questions.

The project was built to reduce the time and effort farmers need to spend switching between different apps and tools. It also includes multilingual support so farmers can use the interface in their preferred language.

Some of the KisanSaathi pages currently use demonstration or sample data. Live weather and location features use external APIs, while Firebase Authentication and Cloud Firestore handle registered farmer accounts and profiles.

## Problem and Solution

Farmers may need weather updates, soil data, crop schedules, mandi information, and crop-health guidance. Finding these services separately can be confusing and time-consuming.

KisanSaathi brings these services into a responsive dashboard. The application provides a central place for farmers to view information, track farming tasks, explore available crops, and communicate with an agricultural chatbot.

## Key Features

- **Farmer Dashboard** - Displays the detected location, weather, soil summary, crop listings, and alerts.
- **Soil Intelligence** - Shows nitrogen, phosphorus, potassium, fertility, and crop recommendations.
- **Crop Planner** - Allows a farmer to select a crop and area, view scheduled tasks, and track completed activities.
- **Crop Health** - Supports crop image upload and displays a demonstration diagnosis, symptoms, treatment, and prevention advice.
- **Digital Mandi** - Includes crop listings, auction-style bids, maximum-quantity validation, and a demonstration checkout flow.
- **Agriculture Chatbot** - Answers keyword-based farming questions using a local knowledge base and simple language detection.
- **User Authentication** - Supports Firebase phone-number signup and login with OTP verification.
- **Guest Mode** - Lets visitors explore the dashboard without creating a Firebase account.
- **Multilingual Interface** - Includes English, Hindi, Marathi, Punjabi, and Gujarati interface support.
- **Responsive Design** - Works on desktop, tablet, and mobile screen sizes.

## Technologies Used

| Technology | Use in KisanSaathi |
| --- | --- |
| React 19 | Builds the user interface |
| TypeScript | Adds type safety to frontend code |
| Vite | Runs and builds the frontend |
| Tailwind CSS | Provides responsive styling |
| Radix UI | Provides accessible UI components |
| TanStack Router | Handles frontend routes |
| TanStack Query | Handles frontend queries and mutations |
| Motion | Provides interface animations |
| Node.js | Runs the Express backend |
| Express.js | Provides the standalone backend server |
| Firebase Authentication | Handles phone OTP signup and login |
| Cloud Firestore | Stores farmer profile documents |
| Open-Meteo | Provides live weather and geocoding data |
| BigDataCloud | Provides reverse geocoding for the soil page |
| pnpm | Installs and runs the frontend workspace |

## How the Application Works

1. The user opens the welcome page.
2. The user signs up or logs in using a verified phone number.
3. Firebase stores the authentication session, and Firestore stores the farmer profile.
4. The protected dashboard routes become available after login or guest access.
5. The dashboard gets the default or selected location.
6. Open-Meteo provides live weather information.
7. The soil, planner, mandi, health, and chatbot pages use local data or demonstration logic.

## Authentication

KisanSaathi uses Firebase Phone Authentication.

During signup, the user enters:

- Phone number
- Full name
- Location
- Preferred language

After Firebase verifies the OTP, the application creates a document at:

```text
farmers/{firebase-user-id}
```

The document includes the phone number, name, location, language preference, and Firestore creation timestamp.

The login process checks whether a matching farmer profile exists before opening the dashboard. Guest access is stored in the browser and is different from Firebase authentication.

## Project Structure

```text
KisanSathi/
├── frontend/
│   ├── public/
│   │   └── assets/
│   ├── src/
│   │   ├── components/
│   │   ├── context/
│   │   ├── data/
│   │   ├── hooks/
│   │   ├── lib/
│   │   ├── pages/
│   │   ├── types/
│   │   ├── App.tsx
│   │   └── main.tsx
│   ├── .env.example
│   ├── package.json
│   └── vite.config.js
├── backend/
│   ├── server.js
│   └── package.json
├── firebase.json
├── firestore.rules
├── package.json
├── pnpm-workspace.yaml
└── README.md
```

## Firebase Configuration

Create or open a Firebase project and complete these steps:

1. Register a Web application in Firebase Project Settings.
2. Enable the Phone sign-in method under Firebase Authentication.
3. Add your deployed frontend domain to Authorized Domains.
4. Enable Cloud Firestore.
5. Apply the rules from `firestore.rules`.

Create `frontend/.env.local` using `frontend/.env.example`:

```env
VITE_FIREBASE_API_KEY=
VITE_FIREBASE_AUTH_DOMAIN=
VITE_FIREBASE_PROJECT_ID=
VITE_FIREBASE_STORAGE_BUCKET=
VITE_FIREBASE_MESSAGING_SENDER_ID=
VITE_FIREBASE_APP_ID=
VITE_FIREBASE_MEASUREMENT_ID=
```

Do not add real service-account private keys or secret credentials to this README or to the frontend environment file.

## Installation

### Requirements

- Node.js 16 or newer
- pnpm 7 or newer
- npm
- A Firebase project

### Clone the Project

```bash
git clone <your-repository-url>
cd KisanSathi
```

### Install Frontend Dependencies

```bash
cd frontend
pnpm install
```

### Install Backend Dependencies

Open another terminal:

```bash
cd backend
pnpm install
```

## Running the Project Locally

### Run the Frontend

```bash
cd frontend
pnpm dev
```

The Vite development server shows the local frontend URL in the terminal.

### Run the Backend

The backend package includes:

```json
"scripts": {
  "start": "node server.js",
  "dev": "node server.js"
}
```

Start it from the backend folder:

```bash
cd backend
pnpm dev
```

The backend uses the `PORT` value provided by the server environment.

The current Express backend provides a basic status endpoint:

```text
GET /
```

It returns:

```text
Farmer Brain API is running...
```

The frontend dashboard does not currently depend on this Express endpoint for authentication or weather data.

## Backend API

The backend currently contains only one implemented API route:

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/` | Confirms that the backend server is running |

Example:

```bash
curl https://<your-render-service>.onrender.com/
```

## Demo Data

The following parts are demonstrations or use local browser data:

- Crop listings and bids
- Soil records and crop recommendations
- Mandi price calculations
- Crop-health diagnosis
- Checkout success flow
- Chatbot responses

These screens should not be treated as verified agricultural measurements or live market prices.

The crop planner and guest login use browser `localStorage`. Registered farmer profile data is stored in Cloud Firestore.

## Frontend Scripts

| Command | Use |
| --- | --- |
| `pnpm dev` | Starts the Vite development server |
| `pnpm build` | Creates a production build |
| `pnpm typecheck` | Runs TypeScript checking |
| `pnpm check` | Runs the source checker |
| `pnpm fix` | Applies available source fixes |

## Backend Deployment on Render

The repository does not include a `render.yaml` file, so configure the backend manually.

Suggested Render settings:

| Setting | Value |
| --- | --- |
| Root directory | `backend` |
| Runtime | Node.js |
| Build command | `pnpm install` |
| Start command | `pnpm start` |
| Environment variable | `PORT` |

The server reads `PORT` and uses port `5000` when no port is provided.

## Frontend Deployment

Build the frontend:

```bash
cd frontend
pnpm build
```

Deploy the generated `frontend/dist` folder to a static hosting service.

Use these general settings:

| Setting | Value |
| --- | --- |
| Root directory | `frontend` |
| Build command | `pnpm build` |
| Output directory | `dist` |
| SPA rewrite | Redirect application routes to `index.html` |

Add the frontend hosting domain to Firebase Authentication Authorized Domains.

## Live Demo

[View the Live Application](https://your-live-demo-link.com)

## Future Improvements

- Add real crop-disease image detection
- Add live mandi price feeds
- Add persistent crop listings and bids
- Add real payments and order tracking
- Move demo data to a production database
- Add push notifications
- Expand chatbot knowledge and language support

## Contributors

- **Project Contributor:** [Your Name](https://github.com/your-username)
- Add more contributors and GitHub profiles here.

## License

No license file is currently included in the project. The project owner should add a license before public distribution.
