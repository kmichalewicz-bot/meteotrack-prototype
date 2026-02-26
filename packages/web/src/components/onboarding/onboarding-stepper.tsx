'use client';

interface OnboardingStepperProps { currentStep: number; steps: string[]; }

export function OnboardingStepper({ currentStep, steps }: OnboardingStepperProps) {
  return (
    <div className="w-full max-w-md mx-auto">
      <div className="flex items-center justify-between">
        {steps.map((step, index) => (
          <div key={step} className="flex items-center">
            <div className="flex flex-col items-center">
              <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-mono font-medium transition-all ${index < currentStep ? 'bg-field-700 text-white' : index === currentStep ? 'bg-field-700 text-white ring-4 ring-field-200' : 'bg-soil-200 text-soil-500'}`}>
                {index < currentStep ? <svg width="14" height="14" viewBox="0 0 14 14" fill="none"><path d="M2 7L5.5 10.5L12 3.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg> : index + 1}
              </div>
              <span className={`text-xs mt-1.5 font-body ${index <= currentStep ? 'text-soil-700 font-medium' : 'text-soil-400'}`}>{step}</span>
            </div>
            {index < steps.length - 1 && <div className={`w-12 sm:w-16 h-0.5 mx-1 ${index < currentStep ? 'bg-field-600' : 'bg-soil-200'} transition-colors`} />}
          </div>
        ))}
      </div>
    </div>
  );
}
