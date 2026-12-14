import { useState } from "react";
import { Settings } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { Goals } from "@/lib/store";

const fields: [keyof Goals, string][] = [["kcal", "Цель калорий (ккал)"], ["protein", "Белки (г)"], ["fat", "Жиры (г)"], ["carbs", "Углеводы (г)"]];

export function SettingsDialog({ goals, onSave }: { goals: Goals; onSave: (g: Goals) => void }) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(goals);
  return (
    <Dialog open={open} onOpenChange={(o) => { setOpen(o); if (o) setDraft(goals); }}>
      <DialogTrigger asChild>
        <Button variant="secondary" size="icon" aria-label="Параметры" className="rounded-full"><Settings /></Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader><DialogTitle>Параметры</DialogTitle></DialogHeader>
        <form className="grid gap-4" onSubmit={(e) => { e.preventDefault(); onSave(draft); setOpen(false); }}>
          {fields.map(([k, label]) => (
            <div key={k} className="grid gap-1.5">
              <Label htmlFor={k}>{label}</Label>
              <Input id={k} type="number" min={0} value={draft[k]} onChange={(e) => setDraft({ ...draft, [k]: Number(e.target.value) || 0 })} />
            </div>
          ))}
          <Button type="submit">Сохранить</Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
