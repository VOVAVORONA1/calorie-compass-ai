import { useState } from "react";
import { Settings } from "lucide-react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { goalsSchema, type Goals } from "@/lib/store";

const fields: [keyof Goals, string][] = [["kcal", "Цель калорий (ккал)"], ["protein", "Белки (г)"], ["fat", "Жиры (г)"], ["carbs", "Углеводы (г)"]];

export function SettingsDialog({ goals, onSave }: { goals: Goals; onSave: (g: Goals) => void }) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(goals);
  const save = (value: Goals) => {
    if (!goalsSchema.safeParse(value).success) return false;
    try { onSave(value); return true; }
    catch (error) { toast.error(error instanceof Error ? error.message : "Не удалось сохранить параметры"); return false; }
  };
  return (
    <Dialog open={open} onOpenChange={(o) => { setOpen(o); if (o) setDraft(goals); }}>
      <DialogTrigger asChild>
        <Button variant="secondary" size="icon" aria-label="Параметры" className="rounded-full"><Settings /></Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader><DialogTitle>Параметры</DialogTitle></DialogHeader>
        <p className="text-sm text-muted-foreground">Допустимые значения сохраняются автоматически в этом браузере.</p>
        <form className="grid gap-4" onSubmit={(e) => { e.preventDefault(); if (save(draft)) { setOpen(false); toast.success("Параметры сохранены"); } }}>
          {fields.map(([k, label]) => (
            <div key={k} className="grid gap-1.5">
              <Label htmlFor={k}>{label}</Label>
              <Input id={k} type="number" min={k === "kcal" ? 1 : 0} step="any" required value={Number.isFinite(draft[k]) ? draft[k] : ""} onChange={(e) => { const value = { ...draft, [k]: e.target.valueAsNumber }; setDraft(value); save(value); }} />
            </div>
          ))}
          <Button type="submit">Сохранить</Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
