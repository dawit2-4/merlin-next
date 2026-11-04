"use client";

import React, { useState, useEffect } from "react";
import { WelcomeScreen } from "@/features/onboarding/components/WelcomeScreen";
import { CreateAccountScreen } from "@/features/auth/components/CreateAccountScreen";
import { EmailVerificationScreen } from "@/features/auth/components/EmailVerificationScreen";
import { FinishAccountSetupScreen } from "@/features/onboarding/components/FinishAccountSetupScreen";
import { SelectProfileAuthScreen } from "@/features/onboarding/components/SelectProfileAuthScreen";
import { StudentDashboardScreen } from "@/features/dashboard/components/StudentDashboardScreen";
import { LoginScreen } from "@/features/auth/components/LoginScreen";

export default function OnboardingPage() {
  const [currentStep, setCurrentStep] = useState<number>(1);
  const [userEmail, setUserEmail] = useState<string>("you@example.com");

  useEffect(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const stepParam = params.get("step");
      if (stepParam) {
        const stepNum = parseInt(stepParam, 10);
        if (!isNaN(stepNum) && stepNum >= 1 && stepNum <= 8) {
          setCurrentStep(stepNum);
        }
      }
    }
  }, []);

  return (
    <div className="min-h-screen bg-[#111625] flex flex-col">
      <div className="flex-1 flex flex-col">
        {/* Step 1: Welcome Page (Home Page) */}
        {currentStep === 1 && (
          <WelcomeScreen onGetStarted={() => setCurrentStep(2)} />
        )}

        {/* Step 2: Create Account (Account) Pop up above Home */}
        {currentStep === 2 && (
          <CreateAccountScreen
            onSuccess={(data) => {
              setUserEmail(data.email);
              setCurrentStep(3); // Moves directly to Email Verification
            }}
            onNavigateLogin={() => setCurrentStep(6)}
            onClose={() => setCurrentStep(1)}
          />
        )}

        {/* Step 3: Email Verification (Verify) Pop up above Home */}
        {currentStep === 3 && (
          <EmailVerificationScreen
            email={userEmail}
            onSuccess={() => setCurrentStep(4)} // Moves directly to Choose Profile
            onClose={() => setCurrentStep(1)}
          />
        )}

        {/* Step 4: Finish Account Setup (Select Role + Details) */}
        {currentStep === 4 && (
          <FinishAccountSetupScreen
            onSuccess={() => setCurrentStep(8)} // Moves to Student Dashboard
            onClose={() => setCurrentStep(1)}
          />
        )}

        {/* Step 6: Login Screen Pop up above Home */}
        {currentStep === 6 && (
          <LoginScreen
            onSuccess={() => setCurrentStep(7)}
            onNavigateRegister={() => setCurrentStep(2)}
            onClose={() => setCurrentStep(1)}
          />
        )}

        {/* Step 7: Select Profile After Login Pop up above Home */}
        {currentStep === 7 && (
          <SelectProfileAuthScreen
            onSelectRole={() => setCurrentStep(8)}
            onClose={() => setCurrentStep(1)}
          />
        )}

        {/* Step 8: Student Dashboard (Dashboard) */}
        {currentStep === 8 && (
          <StudentDashboardScreen
            onLogout={() => setCurrentStep(6)}
          />
        )}
      </div>
    </div>
  );
}
