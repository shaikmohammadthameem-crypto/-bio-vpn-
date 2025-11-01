"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { Fingerprint, Mail, Lock, Eye, EyeOff, AlertCircle } from "@/components/icons"
import {
  verifyCredentials,
  createSession,
  isAuthenticated,
  verifyFingerprint,
  hasFingerprint,
  authenticateWebAuthn,
} from "@/lib/auth"

export default function LoginPage() {
  const router = useRouter()
  const [showPassword, setShowPassword] = useState(false)
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [isLoading, setIsLoading] = useState(false)
  const [fingerprintAvailable, setFingerprintAvailable] = useState(false)
  const [isFingerprintMode, setIsFingerprintMode] = useState(false)
  const [fingerprintEmail, setFingerprintEmail] = useState("")
  const [isScanningFingerprint, setIsScanningFingerprint] = useState(false)

  useEffect(() => {
    if (isAuthenticated()) {
      router.push("/dashboard")
    }
  }, [router])

  useEffect(() => {
    const checkWebAuthn = async () => {
      try {
        const available =
          window.PublicKeyCredential !== undefined &&
          (await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable())
        setFingerprintAvailable(available)
      } catch (error) {
        setFingerprintAvailable(false)
      }
    }

    checkWebAuthn()
  }, [])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setErrors({})

    if (!email.trim()) {
      setErrors({ email: "Email is required" })
      return
    }

    if (!password) {
      setErrors({ password: "Password is required" })
      return
    }

    setIsLoading(true)

    try {
      const user = verifyCredentials(email, password)

      if (!user) {
        setErrors({ submit: "Invalid email or password" })
        setIsLoading(false)
        return
      }

      createSession(user)
      router.push("/dashboard")
    } catch (error) {
      setErrors({ submit: "An error occurred. Please try again." })
      setIsLoading(false)
    }
  }

  const handleFingerprintLogin = async () => {
    if (!fingerprintEmail.trim()) {
      setErrors({ fingerprint: "Please enter your email first" })
      return
    }

    setIsScanningFingerprint(true)
    setErrors({})

    try {
      if (!hasFingerprint(fingerprintEmail)) {
        setErrors({ fingerprint: "No fingerprint enrolled for this email. Please sign up with fingerprint first." })
        setIsScanningFingerprint(false)
        return
      }

      const webAuthnSuccess = await authenticateWebAuthn(fingerprintEmail)

      if (!webAuthnSuccess) {
        const user = verifyFingerprint(fingerprintEmail, "")

        if (!user) {
          setErrors({ fingerprint: "Fingerprint verification failed. Please try again or use email/password login." })
          setIsScanningFingerprint(false)
          return
        }

        createSession(user)
        router.push("/dashboard")
        return
      }

      const user = verifyFingerprint(fingerprintEmail, "")
      if (!user) {
        setErrors({ fingerprint: "User not found. Please sign up first." })
        setIsScanningFingerprint(false)
        return
      }

      createSession(user)
      router.push("/dashboard")
    } catch (error) {
      setErrors({ fingerprint: "Fingerprint authentication failed. Please try again." })
      setIsScanningFingerprint(false)
    }
  }

  if (isFingerprintMode) {
    return (
      <div className="min-h-screen bg-background flex flex-col">
        {/* Header */}
        <nav className="border-b border-border px-6 py-5 bg-card">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 bg-foreground rounded-lg flex items-center justify-center">
                <Fingerprint className="w-5 h-5 text-background" />
              </div>
              <span className="text-xl font-semibold text-foreground">BioAuth</span>
            </div>
          </div>
        </nav>

        {/* Main Content */}
        <div className="flex-1 flex items-center justify-center px-4 py-12">
          <div className="w-full max-w-sm">
            {/* Card */}
            <div className="bg-card border border-border rounded-xl overflow-hidden shadow-sm">
              {/* Header */}
              <div className="h-24 bg-foreground relative overflow-hidden flex items-center justify-center">
                <div className="w-14 h-14 bg-background/20 rounded-lg flex items-center justify-center">
                  <Fingerprint className="w-7 h-7 text-background" />
                </div>
              </div>

              {/* Content */}
              <div className="p-8">
                <h1 className="text-2xl font-bold text-foreground mb-2 text-center">Fingerprint Login</h1>
                <p className="text-center text-muted-foreground text-sm mb-8">
                  Authenticate securely with your fingerprint
                </p>

                <div className="space-y-6">
                  {/* Email Field */}
                  <div>
                    <label className="block text-sm font-medium text-foreground mb-2">Email Address</label>
                    <div className="relative">
                      <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                      <input
                        type="email"
                        value={fingerprintEmail}
                        onChange={(e) => setFingerprintEmail(e.target.value)}
                        placeholder="your.email@example.com"
                        disabled={isScanningFingerprint}
                        className={`w-full pl-10 pr-3 py-2.5 border rounded-lg focus:outline-none focus:ring-2 transition-all duration-200 text-sm bg-background ${
                          errors.fingerprint
                            ? "border-destructive focus:ring-destructive/20"
                            : "border-input focus:border-primary focus:ring-primary/20"
                        }`}
                      />
                    </div>
                  </div>

                  {/* Scanner Animation */}
                  <div className="flex justify-center py-6">
                    <div
                      className={`w-28 h-28 rounded-full border-2 flex items-center justify-center transition-all duration-300 ${
                        isScanningFingerprint ? "border-primary bg-primary/5 animate-pulse" : "border-input bg-muted"
                      }`}
                    >
                      <Fingerprint
                        className={`w-14 h-14 ${
                          isScanningFingerprint ? "text-primary animate-bounce" : "text-muted-foreground"
                        }`}
                      />
                    </div>
                  </div>

                  {/* Scan Button */}
                  <button
                    type="button"
                    onClick={handleFingerprintLogin}
                    disabled={isScanningFingerprint}
                    className="w-full py-2.5 bg-foreground text-background font-medium rounded-lg hover:bg-foreground/90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed text-sm"
                  >
                    {isScanningFingerprint ? "Scanning..." : "Scan Fingerprint"}
                  </button>

                  {errors.fingerprint && (
                    <div className="p-3 bg-destructive/10 border border-destructive/30 rounded-lg flex items-start gap-2">
                      <AlertCircle className="w-4 h-4 text-destructive flex-shrink-0 mt-0.5" />
                      <p className="text-xs text-destructive">{errors.fingerprint}</p>
                    </div>
                  )}

                  {/* Back Button */}
                  <button
                    type="button"
                    onClick={() => {
                      setIsFingerprintMode(false)
                      setFingerprintEmail("")
                      setErrors({})
                    }}
                    className="w-full py-2.5 border border-input text-foreground font-medium rounded-lg hover:bg-muted transition-colors text-sm"
                  >
                    Back to Email Login
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Header */}
      <nav className="border-b border-border px-6 py-5 bg-card">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-foreground rounded-lg flex items-center justify-center">
              <Fingerprint className="w-5 h-5 text-background" />
            </div>
            <span className="text-xl font-semibold text-foreground">BioAuth</span>
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <div className="flex-1 flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-sm">
          {/* Card */}
          <div className="bg-card border border-border rounded-xl overflow-hidden shadow-sm">
            {/* Header */}
            <div className="h-24 bg-foreground relative overflow-hidden flex items-center justify-center">
              <div className="w-14 h-14 bg-background/20 rounded-lg flex items-center justify-center">
                <Fingerprint className="w-7 h-7 text-background" />
              </div>
            </div>

            {/* Content */}
            <div className="p-8">
              <h1 className="text-2xl font-bold text-foreground mb-2 text-center">Welcome Back</h1>
              <p className="text-center text-muted-foreground text-sm mb-8">Sign in to your account securely</p>

              <form onSubmit={handleSubmit} className="space-y-6">
                {/* Email Field */}
                <div>
                  <label className="block text-sm font-medium text-foreground mb-2">Email Address</label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="your.email@example.com"
                      className={`w-full pl-10 pr-3 py-2.5 border rounded-lg focus:outline-none focus:ring-2 transition-all duration-200 text-sm bg-background ${
                        errors.email
                          ? "border-destructive focus:ring-destructive/20"
                          : "border-input focus:border-primary focus:ring-primary/20"
                      }`}
                    />
                  </div>
                  {errors.email && (
                    <p className="text-xs text-destructive mt-1.5 flex items-center gap-1">
                      <AlertCircle className="w-3 h-3" />
                      {errors.email}
                    </p>
                  )}
                </div>

                {/* Password Field */}
                <div>
                  <label className="block text-sm font-medium text-foreground mb-2">Password</label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <input
                      type={showPassword ? "text" : "password"}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      className={`w-full pl-10 pr-10 py-2.5 border rounded-lg focus:outline-none focus:ring-2 transition-all duration-200 text-sm bg-background ${
                        errors.password
                          ? "border-destructive focus:ring-destructive/20"
                          : "border-input focus:border-primary focus:ring-primary/20"
                      }`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                  {errors.password && (
                    <p className="text-xs text-destructive mt-1.5 flex items-center gap-1">
                      <AlertCircle className="w-3 h-3" />
                      {errors.password}
                    </p>
                  )}
                </div>

                {/* Remember & Forgot */}
                <div className="flex items-center justify-between text-xs">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input type="checkbox" className="w-3.5 h-3.5 rounded border-input" />
                    <span className="text-muted-foreground">Remember me</span>
                  </label>
                  <a href="#" className="text-primary hover:underline font-medium">
                    Forgot password?
                  </a>
                </div>

                {errors.submit && (
                  <div className="p-3 bg-destructive/10 border border-destructive/30 rounded-lg flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 text-destructive flex-shrink-0 mt-0.5" />
                    <p className="text-xs text-destructive">{errors.submit}</p>
                  </div>
                )}

                {/* Sign In Button */}
                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full py-2.5 bg-foreground text-background font-medium rounded-lg hover:bg-foreground/90 transition-colors mt-8 disabled:opacity-50 disabled:cursor-not-allowed text-sm"
                >
                  {isLoading ? "Signing in..." : "Sign In"}
                </button>
              </form>

              {/* Divider */}
              <div className="flex items-center gap-3 my-6">
                <div className="flex-1 h-px bg-border"></div>
                <span className="text-xs text-muted-foreground font-medium">OR</span>
                <div className="flex-1 h-px bg-border"></div>
              </div>

              {/* Biometric Login */}
              <button
                type="button"
                onClick={() => setIsFingerprintMode(true)}
                className="w-full py-2.5 border border-input text-foreground font-medium rounded-lg hover:bg-muted transition-colors flex items-center justify-center gap-2 text-sm"
              >
                <Fingerprint className="w-4 h-4" />
                Use Fingerprint
              </button>

              {/* Sign Up Link */}
              <p className="text-center text-muted-foreground text-sm mt-6">
                Don't have an account?{" "}
                <Link href="/enroll" className="text-primary hover:underline font-medium">
                  Sign up
                </Link>
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
