import { useState } from "react";
import { Plus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { foodSchema } from "@/lib/store";
import type { FoodItem } from "@/lib/ai.functions";

const fields = [["grams", "Вес порции (г)"], ["kcal", "Калории (ккал)"], ["protein", "Белки (г)"], ["fat", "Жиры (г)"], ["carbs", "Углеводы (г)"]] as const;

export function ManualFoodDialog({ onAdd, disabled }: { onAdd: (item: FoodItem) => void; disabled: boolean }) {
  const [open, setOpen] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild><Button variant="secondary" className="mt-3 w-full rounded-2xl" disabled={disabled}><Plus />Добавить вручную</Button></DialogTrigger>
      <DialogContent className="max-h-[90dvh] overflow-y-auto">
        <DialogHeader><DialogTitle>Добавить вручную</DialogTitle></DialogHeader>
        <p className="text-sm text-muted-foreground">Введите КБЖУ за всю порцию, а не за 100 г. Запись добавится в выбранный день.</p>
        <form className="grid gap-4" onSubmit={(event) => {
          event.preventDefault();
          const data = new FormData(event.currentTarget);
          const parsed = foodSchema.safeParse({ name: data.get("name"), ...Object.fromEntries(fields.map(([key]) => [key, Number(data.get(key))])) });
          if (!parsed.success) { toast.error("Укажите название, вес больше нуля и неотрицательные КБЖУ"); return; }
          try { onAdd(parsed.data); setOpen(false); }
          catch (error) { toast.error(error instanceof Error ? error.message : "Не удалось сохранить блюдо"); }
        }}>
          <div className="grid gap-1.5"><Label htmlFor="manual-name">Название блюда</Label><Input id="manual-name" name="name" required maxLength={200} placeholder="Например, овсянка" /></div>
          <div className="grid grid-cols-2 gap-3">
            {fields.map(([key, label]) => <div key={key} className="grid gap-1.5"><Label htmlFor={`manual-${key}`}>{label}</Label><Input id={`manual-${key}`} name={key} type="number" required min={key === "grams" ? 0.01 : 0} step="any" placeholder="0" /></div>)}
          </div>
          <Button type="submit">Добавить в дневник</Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}