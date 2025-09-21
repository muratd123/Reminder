import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Search, Filter } from "lucide-react";
import { type Category } from "@shared/schema";
import { cn } from "@/lib/utils";

interface SearchFilterProps {
  categories: Category[];
  onSearch: (query: string, categoryId?: string) => void;
  className?: string;
}

export function SearchFilter({ categories, onSearch, className }: SearchFilterProps) {
  const [query, setQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");

  const handleSearch = (newQuery?: string, newCategory?: string) => {
    const searchQuery = newQuery !== undefined ? newQuery : query;
    const categoryId = newCategory !== undefined ? newCategory : selectedCategory;
    
    onSearch(searchQuery, categoryId === "all" ? undefined : categoryId);
  };

  const handleQueryChange = (value: string) => {
    setQuery(value);
    // Debounce search
    const timeoutId = setTimeout(() => {
      handleSearch(value);
    }, 300);
    
    return () => clearTimeout(timeoutId);
  };

  const handleCategoryChange = (value: string) => {
    setSelectedCategory(value);
    handleSearch(undefined, value);
  };

  return (
    <section className={cn("container mx-auto px-4 pb-6", className)} data-testid="search-filter">
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
          <Input
            type="text"
            placeholder="Search reminders..."
            value={query}
            onChange={(e) => handleQueryChange(e.target.value)}
            className="pl-10 pr-4 py-3 bg-card border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-ring"
            data-testid="search-input"
          />
        </div>
        
        <div className="flex space-x-2">
          <Select value={selectedCategory} onValueChange={handleCategoryChange}>
            <SelectTrigger className="px-4 py-3 bg-card border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-ring min-w-[140px]" data-testid="category-select">
              <SelectValue placeholder="All Categories" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Categories</SelectItem>
              {categories.map((category) => (
                <SelectItem key={category.id} value={category.id}>
                  {category.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          
          <Button
            variant="outline"
            size="icon"
            className="px-4 py-3 bg-card border border-border rounded-lg hover:bg-accent transition-colors"
            data-testid="filter-button"
          >
            <Filter className="w-4 h-4 text-muted-foreground" />
          </Button>
        </div>
      </div>
    </section>
  );
}
