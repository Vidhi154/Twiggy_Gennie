
import { useState } from "react";
import {
  Sparkles,
  ShieldCheck,
  Utensils,
  MapPin,
  Eye,
  EyeOff
} from "lucide-react";

import { publicApi } from "../../services/api";

const initialForm = {
  username: "",
  email: "",
  password: "",
  city: "",
  address: "",
  latitude: null,
  longitude: null,
  diet: "veg",
  allergens: "",
  budget: "500"
};

export default function AuthPage({ onAuthenticated, notice }) {
  const [mode, setMode] = useState("login");

  const [form, setForm] = useState(initialForm);

  const [login, setLogin] = useState({
    email: "",
    password: ""
  });

  const [showLoginPassword, setShowLoginPassword] =
    useState(false);

  const [showSignupPassword, setShowSignupPassword] =
    useState(false);

  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const updateForm = (key, value) => {
    setForm(prev => ({
      ...prev,
      [key]: value
    }));
  };

  async function handleLogin(e) {
    e.preventDefault();

    setError("");
    setBusy(true);

    try {
      const response = await publicApi.post(
        "/api/auth/login",
        login
      );

      await onAuthenticated(
        response.data.access_token
      );

    } catch (err) {
      setError(
        err.response?.data?.detail ||
        "Login failed. Check your credentials."
      );

    } finally {
      setBusy(false);
    }
  }


async function getCoordinates(address, city) {
  const query = `${address}, ${city}`;

  const url = new URL(
    "https://nominatim.openstreetmap.org/search"
  );

  url.search = new URLSearchParams({
    q: query,
    format: "json",
    limit: "1",
    countrycodes: "in"
  });

  const response = await fetch(url);

  if (!response.ok) {
    throw new Error("Could not find your delivery location.");
  }

  const results = await response.json();

  if (!results.length) {
    throw new Error(
      "Address not found. Please enter a more complete address."
    );
  }

  return {
    latitude: Number(results[0].lat),
    longitude: Number(results[0].lon)
  };
}

async function handleSignup(e) {
  e.preventDefault();

  setError("");
  setBusy(true);

  try {
    const coordinates = await getCoordinates(
      form.address,
      form.city
    );

    const payload = {
      ...form,

      ...coordinates,

      budget: Number(form.budget),

      allergens: form.allergens
        .split(",")
        .map(item => item.trim().toLowerCase())
        .filter(Boolean)
    };

    const response = await publicApi.post(
      "/api/auth/signup",
      payload
    );

    await onAuthenticated(
      response.data.access_token
    );

  } catch (err) {
    setError(
      err.response?.data?.detail ||
      err.message ||
      "Could not create your account."
    );

  } finally {
    setBusy(false);
  }
}

  return (
    <div className="login-screen">

      <div className="login-card auth-card">

        {/* BRAND */}
        <div className="brand-mark">
          <Utensils size={27} />
        </div>

        <div className="eyebrow">
          YOUR AI FOOD COMPANION
        </div>

        <h1>
          Meet <span>Genie.</span>
        </h1>

        <p>
          Discover food you'll love.
          Order smarter with your personal AI assistant.
        </p>

        {/* LOGIN / SIGNUP TABS */}
        <div className="auth-tabs">

          <button
            type="button"
            className={mode === "login" ? "active" : ""}
            onClick={() => {
              setMode("login");
              setError("");
            }}
          >
            Login
          </button>

          <button
            type="button"
            className={mode === "signup" ? "active" : ""}
            onClick={() => {
              setMode("signup");
              setError("");
            }}
          >
            Create Account
          </button>

        </div>

        {notice && (
          <p className="error-text">{notice}</p>
        )}

        {/* LOGIN FORM */}
        {mode === "login" ? (

          <form onSubmit={handleLogin}>

            <label className="field-label">
              Email
            </label>

            <input
              className="token-input"
              type="email"
              required
              value={login.email}
              onChange={e =>
                setLogin(prev => ({
                  ...prev,
                  email: e.target.value
                }))
              }
              placeholder="you@example.com"
            />

            <label className="field-label">
              Password
            </label>

            <div className="password-wrapper">

              <input
                className="token-input password-input"
                type={showLoginPassword ? "text" : "password"}
                required
                value={login.password}
                onChange={e =>
                  setLogin(prev => ({
                    ...prev,
                    password: e.target.value
                  }))
                }
                placeholder="Your password"
              />

              <button
                type="button"
                className="password-toggle"
                onClick={() =>
                  setShowLoginPassword(prev => !prev)
                }
                aria-label={
                  showLoginPassword
                    ? "Hide password"
                    : "Show password"
                }
              >
                {showLoginPassword
                  ? <EyeOff size={19} />
                  : <Eye size={19} />
                }
              </button>

            </div>

            {error && (
              <p className="error-text">{error}</p>
            )}

            <button
              type="submit"
              className="primary-button full-button auth-submit"
              disabled={busy}
            >
              {busy ? "Signing in..." : "Login to Genie"}
              <Sparkles size={17} />
            </button>

          </form>

        ) : (

          /* CREATE ACCOUNT FORM */
          <form onSubmit={handleSignup}>

            <label className="field-label">
              Username
            </label>

            <input
              className="token-input"
              required
              value={form.username}
              onChange={e =>
                updateForm("username", e.target.value)
              }
              placeholder="Your name"
            />

            <label className="field-label">
              Email
            </label>

            <input
              className="token-input"
              type="email"
              required
              value={form.email}
              onChange={e =>
                updateForm("email", e.target.value)
              }
              placeholder="you@example.com"
            />

            <label className="field-label">
              Password
            </label>

            <div className="password-wrapper">

              <input
                className="token-input password-input"
                type={showSignupPassword ? "text" : "password"}
                minLength={8}
                required
                value={form.password}
                onChange={e =>
                  updateForm("password", e.target.value)
                }
                placeholder="At least 8 characters"
              />

              <button
                type="button"
                className="password-toggle"
                onClick={() =>
                  setShowSignupPassword(prev => !prev)
                }
                aria-label={
                  showSignupPassword
                    ? "Hide password"
                    : "Show password"
                }
              >
                {showSignupPassword
                  ? <EyeOff size={19} />
                  : <Eye size={19} />
                }
              </button>

            </div>

            <label className="field-label">
              <MapPin size={13} /> City
            </label>

            <input
              className="token-input"
              required
              value={form.city}
              onChange={e =>
                updateForm("city", e.target.value)
              }
              placeholder="e.g. Bengaluru"
            />

            <label className="field-label">
              Delivery Address
            </label>

            <textarea
              className="token-input auth-textarea"
              required
              value={form.address}
              onChange={e =>
                updateForm("address", e.target.value)
              }
              placeholder="House number, street, area, PIN code"
            />

            <label className="field-label">
              Diet Preference
            </label>

            <select
              className="token-input"
              value={form.diet}
              onChange={e =>
                updateForm("diet", e.target.value)
              }
            >
              <option value="veg">Vegetarian</option>
              <option value="eggetarian">Eggetarian</option>
              <option value="nonveg">Non-vegetarian</option>
              <option value="jain">Jain</option>
            </select>

            <label className="field-label">
              Allergens (comma separated)
            </label>

            <input
              className="token-input"
              value={form.allergens}
              onChange={e =>
                updateForm("allergens", e.target.value)
              }
              placeholder="peanuts, dairy, gluten"
            />

            <label className="field-label">
              Default Budget (₹)
            </label>

            <input
              className="token-input"
              type="number"
              min="1"
              required
              value={form.budget}
              onChange={e =>
                updateForm("budget", e.target.value)
              }
            />

            {error && (
              <p className="error-text">{error}</p>
            )}

            <button
              type="submit"
              className="primary-button full-button auth-submit"
              disabled={busy}
            >
              {busy ? "Creating account..." : "Create Account"}
              <Sparkles size={17} />
            </button>

          </form>

        )}

        {/* SECURITY NOTE */}
        <div className="secure-note">
          <ShieldCheck size={15} />

          <span>
            Your profile and dietary preferences are
            used for safer recommendations.
          </span>
        </div>

      </div>

    </div>
  );
}
