import { FileQuestion } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';

export function NotFoundPage() {
  const navigate = useNavigate();
  return (
    <div className="mx-auto flex min-h-[70vh] max-w-md flex-col items-center justify-center text-center">
      <FileQuestion className="h-12 w-12 text-muted-foreground" />
      <p className="mt-4 font-mono text-sm text-status-subutilizado">404</p>
      <h1 className="mt-1 text-xl font-semibold">Página não encontrada</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Este endereço não faz parte da estrutura atual do CloudPulse Governance.
      </p>
      <Button className="mt-5" onClick={() => navigate('/')}>Voltar ao início</Button>
    </div>
  );
}
