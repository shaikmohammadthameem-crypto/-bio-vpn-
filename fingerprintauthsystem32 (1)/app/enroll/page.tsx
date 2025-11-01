"use client"

import type React from "react"

import { useState } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { Mail, Lock, User, Eye, EyeOff, AlertCircle, CheckCircle, Fingerprint } from "@/components/icons"
import { createUser, registerFingerprint, registerWebAuthn } from "@/lib/auth"

export default function SignupPage() {
  const router = useRouter()
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
    confirmPassword: "",
  })
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [successMessage, setSuccessMessage] = useState("")

  const [fingerprintStep, setFingerprintStep] = useState(false)
  const [fingerprintData, setFingerprintData] = useState<string | null>(null)
  const [isFingerprintCapturing, setIsFingerprintCapturing] = useState(false)
  const [fingerprintMessage, setFingerprintMessage] = useState("")
  const [currentUser, setCurrentUser] = useState<any>(null)

  const validateForm = () => {
    const newErrors: Record<string, string> = {}

    if (!formData.name.trim()) {
      newErrors.name = "Full name is required"
    }

    if (!formData.email.trim()) {
      newErrors.email = "Email is required"
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.email = "Please enter a valid email"
    }

    if (!formData.password) {
      newErrors.password = "Password is required"
    } else if (formData.password.length < 6) {
      newErrors.password = "Password must be at least 6 characters"
    }

    if (formData.password !== formData.confirmPassword) {
      newErrors.confirmPassword = "Passwords do not match"
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleCaptureFingerprint = async () => {
    setIsFingerprintCapturing(true)
    setFingerprintMessage("Initializing fingerprint scanner...")

    try {
      const fingerprintId = await registerWebAuthn(currentUser.email, currentUser.name)

      if (!fingerprintId) {
        setFingerprintMessage("Fingerprint enrollment cancelled. You can add it later.")
        setTimeout(() => {
          setSuccessMessage("Account created! Redirecting to login...")
          setTimeout(() => {
            router.push("/")
          }, 2000)
        }, 1500)
        return
      }

      setFingerprintData(fingerprintId)
      setFingerprintMessage("Fingerprint enrolled successfully!")

      if (currentUser) {
        registerFingerprint(currentUser.email, fingerprintId)
      }

      setTimeout(() => {
        setSuccessMessage("Account created with fingerprint! Redirecting to login...")
        setTimeout(() => {
          router.push("/")
        }, 2000)
      }, 1500)
    } catch (error) {
      setFingerprintMessage("Fingerprint enrollment not available on this device. You can add it later in settings.")
      setTimeout(() => {
        setSuccessMessage("Account created! Redirecting to login...")
        setTimeout(() => {
          router.push("/")
        }, 2000)
      }, 2000)
    } finally {
      setIsFingerprintCapturing(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!validateForm()) {
      return
    }

    setIsLoading(true)

    try {
      const user = createUser(formData.email, formData.password, formData.name)

      if (!user) {
        setErrors({ email: "This email is already registered" })
        setIsLoading(false)
        return
      }

      setCurrentUser(user)
      setFingerprintStep(true)
      setIsLoading(false)
    } catch (error) {
      setErrors({ submit: "An error occurred. Please try again." })
      setIsLoading(false)
    }
  }

  if (fingerprintStep) {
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
                <h1 className="text-2xl font-bold text-foreground mb-2 text-center">Add Fingerprint</h1>
                <p className="text-center text-muted-foreground text-sm mb-8">
                  Secure your account with biometric authentication
                </p>

                {successMessage && (
                  <div className="mb-6 p-3 bg-green-50 border border-green-300 rounded-lg flex items-start gap-2">
                    <CheckCircle className="w-4 h-4 text-green-600 flex-shrink-0 mt-0.5" />
                    <p className="text-xs text-green-700">{successMessage}</p>
                  </div>
                )}

                {fingerprintMessage && (
                  <div
                    className={`mb-6 p-3 rounded-lg flex items-start gap-2 ${
                      fingerprintMessage.includes("successfully")
                        ? "bg-green-50 border border-green-300"
                        : "bg-blue-50 border border-blue-300"
                    }`}
                  >
                    <Fingerprint
                      className={`w-4 h-4 flex-shrink-0 mt-0.5 ${
                        fingerprintMessage.includes("successfully") ? "text-green-600" : "text-blue-600"
                      }`}
                    />
                    <p
                      className={`text-xs ${
                        fingerprintMessage.includes("successfully") ? "text-green-700" : "text-blue-700"
                      }`}
                    >
                      {fingerprintMessage}
                    </p>
                  </div>
                )}

                <div className="space-y-6">
                  {/* Scanner Animation */}
                  <div className="flex justify-center">
                    <div
                      className={`w-28 h-28 rounded-full border-2 flex items-center justify-center transition-all duration-300 ${
                        isFingerprintCapturing
                          ? "border-primary bg-primary/5 animate-pulse"
                          : fingerprintData
                            ? "border-green-500 bg-green-50"
                            : "border-input bg-muted"
                      }`}
                    >
                      <Fingerprint
                        className={`w-14 h-14 ${
                          isFingerprintCapturing
                            ? "text-primary animate-bounce"
                            : fingerprintData
                              ? "text-green-600"
                              : "text-muted-foreground"
                        }`}
                      />
                    </div>
                  </div>

                  {/* Capture Button */}
                  <button
                    type="button"
                    onClick={handleCaptureFingerprint}
                    disabled={isFingerprintCapturing || !!fingerprintData}
                    className="w-full py-2.5 bg-foreground text-background font-medium rounded-lg hover:bg-foreground/90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed text-sm"
                  >
                    {isFingerprintCapturing
                      ? "Scanning..."
                      : fingerprintData
                        ? "Fingerprint Enrolled ✓"
                        : "Scan Fingerprint"}
                  </button>

                  {/* Skip Option */}
                  <button
                    type="button"
                    onClick={() => {
                      setSuccessMessage("Account created! Redirecting to login...")
                      setTimeout(() => {
                        router.push("/")
                      }, 2000)
                    }}
                    className="w-full py-2.5 border border-input text-foreground font-medium rounded-lg hover:bg-muted transition-colors text-sm"
                  >
                    Skip for Now
                  </button>
                </div>

                {/* Info Box */}
                <div className="mt-6 p-3 bg-blue-50 border border-blue-300 rounded-lg">
                  <p className="text-xs text-blue-700">
                    <strong>Tip:</strong> Fingerprint authentication provides extra security to your account.
                  </p>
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
              <User className="w-5 h-5 text-background" />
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
                <User className="w-7 h-7 text-background" />
              </div>
            </div>

            {/* Content */}
            <div className="p-8">
              <h1 className="text-2xl font-bold text-foreground mb-2 text-center">Create Account</h1>
              <p className="text-center text-muted-foreground text-sm mb-8">Set up your secure biometric account</p>

              <form onSubmit={handleSubmit} className="space-y-5">
                {/* Full Name Field */}
                <div>
                  <label className="block text-sm font-medium text-foreground mb-2">Full Name</label>
                  <div className="relative">
                    <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <input
                      type="text"
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      placeholder="John Doe"
                      className={`w-full pl-10 pr-3 py-2.5 border rounded-lg focus:outline-none focus:ring-2 transition-all duration-200 text-sm bg-background ${
                        errors.name
                          ? "border-destructive focus:ring-destructive/20"
                          : "border-input focus:border-primary focus:ring-primary/20"
                      }`}
                    />
                  </div>
                  {errors.name && (
                    <p className="text-xs text-destructive mt-1.5 flex items-center gap-1">
                      <AlertCircle className="w-3 h-3" />
                      {errors.name}
                    </p>
                  )}
                </div>

                {/* Email Field */}
                <div>
                  <label className="block text-sm font-medium text-foreground mb-2">Email Address</label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <input
                      type="email"
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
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
                      value={formData.password}
                      onChange={(e) => setFormData({ ...formData, password: e.target.value })}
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

                {/* Confirm Password Field */}
                <div>
                  <label className="block text-sm font-medium text-foreground mb-2">Confirm Password</label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <input
                      type={showConfirmPassword ? "text" : "password"}
                      value={formData.confirmPassword}
                      onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })}
                      placeholder="••••••••"
                      className={`w-full pl-10 pr-10 py-2.5 border rounded-lg focus:outline-none focus:ring-2 transition-all duration-200 text-sm bg-background ${
                        errors.confirmPassword
                          ? "border-destructive focus:ring-destructive/20"
                          : "border-input focus:border-primary focus:ring-primary/20"
                      }`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                    >
                      {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                  {errors.confirmPassword && (
                    <p className="text-xs text-destructive mt-1.5 flex items-center gap-1">
                      <AlertCircle className="w-3 h-3" />
                      {errors.confirmPassword}
                    </p>
                  )}
                </div>

                {errors.submit && (
                  <div className="p-3 bg-destructive/10 border border-destructive/30 rounded-lg flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 text-destructive flex-shrink-0 mt-0.5" />
                    <p className="text-xs text-destructive">{errors.submit}</p>
                  </div>
                )}

                {/* Create Account Button */}
                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full py-2.5 bg-foreground text-background font-medium rounded-lg hover:bg-foreground/90 transition-colors mt-8 disabled:opacity-50 disabled:cursor-not-allowed text-sm"
                >
                  {isLoading ? "Creating Account..." : "Create Account"}
                </button>
              </form>

              {/* Sign In Link */}
              <p className="text-center text-muted-foreground text-sm mt-6">
                Already have an account?{" "}
                <Link href="/" className="text-primary hover:underline font-medium">
                  Sign in
                </Link>
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
