"use client";

import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
    Dialog,
    DialogClose,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog";
import { ArrowRight } from "lucide-react";
import { useState } from "react";

interface OnboardingDialogProps {
    triggerText?: string;
    onComplete?: () => void;
    autoOpen?: boolean;
}

export function OnboardingDialog({ triggerText = "Get Started", onComplete, autoOpen = false }: OnboardingDialogProps) {
    const [step, setStep] = useState(1);
    const [isOpen, setIsOpen] = useState(autoOpen);

    const stepContent = [
        {
            title: "Welcome to Resume AI Editor!",
            description:
                "Transform your resume with AI-powered optimization. Upload your resume, choose from professional LaTeX templates, and use natural language commands to create ATS-optimized resumes that get you noticed.",
            image: "https://images.unsplash.com/photo-1586281380349-632531db7ed4?w=382&h=216&fit=crop&crop=center"
        },
        {
            title: "Upload Your Resume",
            description:
                "Start by uploading your existing resume in PDF, DOC, DOCX, or TXT format. Our AI will analyze your content and suggest improvements.",
            image: "https://images.unsplash.com/photo-1554224155-6726b3ff858f?w=382&h=216&fit=crop&crop=center"
        },
        {
            title: "AI-Powered Editing",
            description:
                "Use natural language commands like 'Make this more ATS-friendly' or 'Improve the work experience section' to optimize your resume with AI assistance.",
            image: "https://images.unsplash.com/photo-1677442136019-21780ecad995?w=382&h=216&fit=crop&crop=center"
        },
        {
            title: "Ready to Start?",
            description:
                "You're now on our Trial Plan with 3 resume uploads and 10 AI edits. Begin building your perfect resume and land your dream job!",
            image: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=382&h=216&fit=crop&crop=center"
        },
    ];

    const totalSteps = stepContent.length;

    const handleContinue = () => {
        if (step < totalSteps) {
            setStep(step + 1);
        }
    };

    const handleComplete = () => {
        setIsOpen(false);
        if (onComplete) {
            onComplete();
        }
    };

    return (
        <Dialog
            open={isOpen}
            onOpenChange={(open) => {
                setIsOpen(open);
                if (open) setStep(1);
            }}
        >
            {!autoOpen && (
                <DialogTrigger asChild>
                    <Button variant="outline">{triggerText}</Button>
                </DialogTrigger>
            )}
            <DialogContent className="gap-0 p-0 [&>button:last-child]:text-white">
                <div className="p-2">
                    <img
                        className="w-full rounded-lg"
                        src={stepContent[step - 1].image}
                        width={382}
                        height={216}
                        alt="onboarding step"
                    />
                </div>
                <div className="space-y-6 px-6 pb-6 pt-3">
                    <DialogHeader>
                        <DialogTitle>{stepContent[step - 1].title}</DialogTitle>
                        <DialogDescription>
                            {stepContent[step - 1].description}
                        </DialogDescription>
                    </DialogHeader>
                    <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                        <div className="flex justify-center space-x-1.5 max-sm:order-1">
                            {[...Array(totalSteps)].map((_, index) => (
                                <div
                                    key={index}
                                    className={cn(
                                        "h-1.5 w-1.5 rounded-full bg-primary",
                                        index + 1 === step ? "bg-primary" : "opacity-20"
                                    )}
                                />
                            ))}
                        </div>
                        <DialogFooter>
                            <Button
                                type="button"
                                variant="ghost"
                                onClick={() => setIsOpen(false)}
                            >
                                Skip
                            </Button>
                            {step < totalSteps ? (
                                <Button
                                    className="group"
                                    type="button"
                                    onClick={handleContinue}
                                >
                                    Next
                                    <ArrowRight
                                        className="-me-1 ms-2 opacity-60 transition-transform group-hover:translate-x-0.5"
                                        size={16}
                                        strokeWidth={2}
                                        aria-hidden="true"
                                    />
                                </Button>
                            ) : (
                                <Button type="button" onClick={handleComplete}>Get Started</Button>
                            )}
                        </DialogFooter>
                    </div>
                </div>
            </DialogContent>
        </Dialog>
    );
}