import { useState } from "react";
import { ArrowRight, Mail, LockKeyhole, Eye, EyeOff } from "lucide-react";
import { api } from "../api";
import { Brand, Avatar, Form, Notice } from "../components/UI";
import illustration from "../split.svg";

export default function Login({ login, notice }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [visible, setVisible] = useState(false);
  return (
    <main className="min-h-dvh grid place-items-center p-4 sm:p-8">
      <div className="login grid md:grid-cols-2">
        <section className="intro">
          <Brand />
          <div className="hidden md:block">
            <h1>
              Split expenses.
              <br />
              <span className="text-emerald-200">Stay friends.</span>
            </h1>
            <p className="mt-4 text-teal-50/85 max-w-xs leading-6">
              Track shared expenses, see who owes what and settle up in a few
              taps.
            </p>
          </div>
          <img className="hidden md:block w-full" src={illustration} alt="" />
        </section>
        <section className="flex flex-col justify-center gap-6 p-6 sm:p-10 lg:p-14">
          <div>
            <h1>Welcome back</h1>
            <p className="mt-2">Sign in to manage your shared expenses.</p>
          </div>
          <Notice error={notice} />
          <Form
            title={
              <>
                Sign in <ArrowRight />
              </>
            }
            submit={async (data) =>
              login((await api.post("/auth/login", data)).data)
            }
          >
            <label>
              Email address
              <span className="field">
                <Mail />
                <input
                  required
                  type="email"
                  autoComplete="username"
                  name="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </span>
            </label>
            <div>
              <label htmlFor="password">Password</label>
              <span className="field">
                <LockKeyhole />
                <input
                  required
                  type={visible ? "text" : "password"}
                  autoComplete="current-password"
                  id="password"
                  name="password"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
                <button
                  type="button"
                  aria-label={visible ? "Hide password" : "Show password"}
                  onClick={() => setVisible(!visible)}
                >
                  {visible ? <EyeOff /> : <Eye />}
                </button>
              </span>
            </div>
          </Form>
          <div className="border-t border-slate-200 pt-5">
            <h2 className="text-sm">Try a demo account</h2>
            <p className="text-sm mt-1 mb-3">
              Choose a name to fill in both fields.
            </p>
            <div className="grid grid-cols-3 gap-2">
              {["Adarsh Nayak", "Muskan Sharma", "Pragya Gupta"].map((name) => (
                <button
                  className="demo"
                  key={name}
                  onClick={() => {
                    setEmail(name.split(" ")[0].toLowerCase() + "@example.com");
                    setPassword("Demo@123");
                  }}
                >
                  <Avatar name={name} />
                  {name.split(" ")[0]}
                </button>
              ))}
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
