import { Check, ChevronDown, Languages } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useTranslation } from "@/contexts/TranslationContext";
import { cn } from "@/lib/utils";
import { useState } from "react";

const TRANSLATION_CONSENT_KEY = "edubank-translation-consent";

type LanguageSelectorProps = {
  lightOnDark?: boolean;
  compact?: boolean;
};

export const LanguageSelector = ({ lightOnDark = false, compact = false }: LanguageSelectorProps) => {
  const [open, setOpen] = useState(false);
  const [consentOpen, setConsentOpen] = useState(false);
  const [pendingLanguage, setPendingLanguage] = useState<string>();
  const [hasConsent, setHasConsent] = useState(() => {
    try {
      return window.localStorage.getItem(TRANSLATION_CONSENT_KEY) === "accepted";
    } catch {
      return false;
    }
  });
  const { language, languages, suggestedLanguage, isReady, hasFailed, setLanguage } = useTranslation();
  const currentLanguage = languages.find((item) => item.code === language) ?? languages[0];
  const suggestion = languages.find((item) => item.code === suggestedLanguage);

  const chooseLanguage = (code: string) => {
    if (code !== "en" && !hasConsent) {
      setPendingLanguage(code);
      setConsentOpen(true);
      setOpen(false);
      return;
    }
    setLanguage(code);
    setOpen(false);
  };

  const continueTranslation = () => {
    const languageCode = pendingLanguage;
    try {
      window.localStorage.setItem(TRANSLATION_CONSENT_KEY, "accepted");
      setHasConsent(true);
    } catch {
      // Consent is kept for the current page when browser storage is disabled.
      setHasConsent(true);
    }
    setPendingLanguage(undefined);
    setConsentOpen(false);
    if (languageCode) setLanguage(languageCode);
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="outline"
          size="sm"
          data-language-selector
          aria-label={`Choose language. Current language: ${currentLanguage.label}`}
          title="Choose language"
          className={cn(
            "h-9 max-w-full gap-1.5 px-2.5",
            lightOnDark && "border-primary-foreground/30 bg-primary-foreground/10 text-primary-foreground hover:bg-primary-foreground/20 hover:text-primary-foreground",
          )}
        >
          <Languages className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span className="shrink-0" aria-hidden="true" translate="no">{currentLanguage.flag}</span>
          <span className={cn("max-w-28 truncate", compact && "hidden sm:inline")}>
            {currentLanguage.label}
          </span>
          {compact && <span className="text-xs uppercase sm:hidden" translate="no">{currentLanguage.code}</span>}
          <ChevronDown className="h-3.5 w-3.5 shrink-0 opacity-70" aria-hidden="true" />
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-72 p-0">
        <Command>
          <CommandInput placeholder="Search languages…" aria-label="Search languages" />
          <CommandList>
            <CommandEmpty>No language found.</CommandEmpty>
            {suggestion && suggestion.code !== language && (
              <CommandGroup heading="Browser preference">
                <CommandItem
                  value={`${suggestion.label} ${suggestion.code} suggested`}
                  onSelect={() => chooseLanguage(suggestion.code)}
                >
                  <span className="mr-2" aria-hidden="true">{suggestion.flag}</span>
                  <span className="flex-1">{suggestion.label}</span>
                  <span className="text-xs text-muted-foreground">Suggested</span>
                </CommandItem>
              </CommandGroup>
            )}
            <CommandGroup heading="Languages">
              {languages.map((item) => (
                <CommandItem
                  key={item.code}
                  value={`${item.label} ${item.code}`}
                  disabled={!isReady && item.code !== "en"}
                  onSelect={() => chooseLanguage(item.code)}
                >
                  <span className="mr-2" aria-hidden="true">{item.flag}</span>
                  <span className="flex-1">{item.label}</span>
                  {language === item.code && <Check className="h-4 w-4 text-primary" aria-hidden="true" />}
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
        {!isReady && (
          <p className="border-t px-3 py-2 text-xs text-muted-foreground" role="status">
            {hasFailed ? "Translation is unavailable. The site remains in English." : "Loading available languages…"}
          </p>
        )}
      </PopoverContent>
      <AlertDialog
        open={consentOpen}
        onOpenChange={(nextOpen) => {
          setConsentOpen(nextOpen);
          if (!nextOpen) setPendingLanguage(undefined);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Translate with Google?</AlertDialogTitle>
            <AlertDialogDescription>
              Google may process text visible on this page, including personal or banking details, to provide translation. Continue only if you are comfortable sharing that information with Google.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setPendingLanguage(undefined)}>Keep English</AlertDialogCancel>
            <AlertDialogAction onClick={continueTranslation}>Continue</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Popover>
  );
};