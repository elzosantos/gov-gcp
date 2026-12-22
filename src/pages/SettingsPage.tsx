import { RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useGovernanceStore } from '@/store/useGovernanceStore';

export function SettingsPage() {
  const currency = useGovernanceStore((state) => state.currency);
  const setCurrency = useGovernanceStore((state) => state.setCurrency);
  const theme = useGovernanceStore((state) => state.theme);
  const setTheme = useGovernanceStore((state) => state.setTheme);
  const dateRangeDays = useGovernanceStore((state) => state.filters.dateRangeDays);
  const setFilters = useGovernanceStore((state) => state.setFilters);
  const resetFilters = useGovernanceStore((state) => state.resetFilters);

  return (
    <div className="mx-auto max-w-[1000px] space-y-5">
      <div>
        <h1 className="text-xl font-semibold">Configurações</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Personalize os parâmetros padrão da sua experiência no Cloud Space.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader><CardTitle>Moeda padrão</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            <p className="text-xs text-muted-foreground">Define a moeda usada nos valores de custo e economia.</p>
            <div className="flex gap-2">
              {(['BRL', 'USD'] as const).map((option) => (
                <Button
                  key={option}
                  type="button"
                  variant={currency === option ? 'default' : 'outline'}
                  onClick={() => setCurrency(option)}
                >
                  {option === 'BRL' ? 'Real (BRL)' : 'Dólar (USD)'}
                </Button>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Tema</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            <p className="text-xs text-muted-foreground">Define a aparência padrão do sistema.</p>
            <div className="flex gap-2">
              {(['light', 'dark'] as const).map((option) => (
                <Button
                  key={option}
                  type="button"
                  variant={theme === option ? 'default' : 'outline'}
                  onClick={() => setTheme(option)}
                >
                  {option === 'light' ? 'Claro' : 'Escuro'}
                </Button>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Período padrão</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            <p className="text-xs text-muted-foreground">Define a janela padrão usada pelas análises.</p>
            <div className="flex gap-2">
              {([7, 30, 90] as const).map((option) => (
                <Button
                  key={option}
                  type="button"
                  variant={dateRangeDays === option ? 'default' : 'outline'}
                  onClick={() => setFilters({ dateRangeDays: option })}
                >
                  {option} dias
                </Button>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Filtros</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            <p className="text-xs text-muted-foreground">Limpa projeto, região, ambiente, status e busca atuais.</p>
            <Button type="button" variant="outline" onClick={resetFilters}>
              <RotateCcw className="mr-2 h-4 w-4" />
              Redefinir filtros
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
