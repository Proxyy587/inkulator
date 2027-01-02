'use client';
import { Moon, Sun } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { flip } from '@/lib/theme';

export const Theme = () => (
  <Button variant="ghost" size="icon" className="text-muted-foreground" aria-label="Switch between light and dark" onClick={flip}>
    <Moon className="dark:hidden" /><Sun className="hidden dark:block" />
  </Button>
);
