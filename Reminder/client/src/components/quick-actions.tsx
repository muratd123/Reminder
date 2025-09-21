import { Button } from "@/components/ui/button";
import { type Category } from "@shared/schema";
import { cn } from "@/lib/utils";

interface QuickActionsProps {
  categories: Category[];
  onCategorySelect: (category: Category) => void;
  className?: string;
}

export function QuickActions({ categories, onCategorySelect, className }: QuickActionsProps) {
  const getCategoryStyle = (categoryName: string) => {
    switch (categoryName.toLowerCase()) {
      case 'mint':
        return 'gradient-mint';
      case 'launch':
        return 'gradient-launch';
      case 'airdrop':
        return 'gradient-airdrop';
      case 'governance':
        return 'gradient-governance';
      case 'staking':
        return 'gradient-staking';
      case 'pre-sale':
        return 'gradient-presale';
      default:
        return 'bg-primary';
    }
  };

  return (
    <section className={cn("container mx-auto px-4 py-6", className)} data-testid="quick-actions">
      <div className="flex overflow-x-auto space-x-3 pb-2">
        {categories.map((category) => (
          <Button
            key={category.id}
            onClick={() => onCategorySelect(category)}
            className={cn(
              "flex-shrink-0 text-white px-4 py-2 rounded-lg text-sm font-medium flex items-center space-x-2 hover:shadow-lg transition-all",
              getCategoryStyle(category.name)
            )}
            data-testid={`quick-action-${category.name.toLowerCase()}`}
          >
            <i className={category.icon} />
            <span>{category.name}</span>
          </Button>
        ))}
      </div>
    </section>
  );
}
