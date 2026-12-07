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
import { useTranslation } from "@/contexts/TranslationContext";
import { cn } from "@/lib/utils";
import { useState } from "react";

type LanguageSelectorProps = {
  lightOnDark?: boolean;
  compact?: boolean;
};

export const LanguageSelector = ({ lightOnDark = false, compact = false }: LanguageSelectorProps) => {
  const [open, setOpen] = useState(false);
  const { language, languages, suggestedLanguage, isReady, hasFailed, setLanguage } = useTranslation();
  const currentLanguage = languages.find((item) => item.code === language) ?? languages[0];
  const suggestion = languages.find((item) => item.code === suggestedLanguage);

  const chooseLanguage = (code: string) => {
    setLanguage(code);
    setOpen(false);
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="outline"
          size="sm"
          aria-label={`Choose language. Current language: ${currentLanguage.label}`}
          title="Choose language"
          className={cn(
            "h-9 max-w-full gap-1.5 px-2.5",
            lightOnDark && "border-primary-foreground/30 bg-primary-foreground/10 text-primary-foreground hover:bg-primary-foreground/20 hover:text-primary-foreground",
          )}
        >
          <Languages className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span className="shrink-0" aria-hidden="true">{currentLanguage.flag}</span>
          <span className={cn("max-w-28 truncate", compact && "hidden sm:inline")}>
            {currentLanguage.label}
          </span>
          {compact && <span className="text-xs uppercase sm:hidden">{currentLanguage.code}</span>}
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
    </Popover>
  );
};