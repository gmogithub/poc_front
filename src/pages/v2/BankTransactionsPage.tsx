import {Link, useParams} from "@tanstack/react-router";
import {ArrowLeft, RefreshCw} from "lucide-react";
import {useAppV2} from "@/store/appSyncStore.ts";
import {AppLoading} from "@/components/AppLoading.tsx";
import {formatAmount, nextStatus, STATUS_STYLES} from "@/lib/transaction.ts";
import {Badge} from "@/components/ui/badge.tsx";
import {Button} from "@/components/ui/button.tsx";
import {Card, CardContent, CardDescription, CardHeader, CardTitle} from "@/components/ui/card.tsx";
import {Table, TableBody, TableCell, TableHead, TableHeader, TableRow} from "@/components/ui/table.tsx";

/** v2 : la banque n'est plus un handler mais un index passé à chaque appel. */
export function BankTransactionsPage() {
  const {bankIndex} = useParams({from: "/v2/banks/$bankIndex"});
  const app = useAppV2();

  if (app === null) {
    return <AppLoading/>;
  }

  const index = Number(bankIndex);
  const bank = app.bank(index);

  if (bank === null) {
    return (
      <div className="space-y-4">
        <p className="text-sm text-muted-foreground">Cette banque n'existe pas (ou plus).</p>
        <Button variant="outline" size="sm" render={<Link to="/v2"/>}>
          <ArrowLeft className="size-4"/>
          Retour aux banques
        </Button>
      </div>
    );
  }

  const transactions = app.transactions(index);
  const total = transactions.reduce((sum, transaction) => sum + transaction.amount, 0);

  return (
    <div className="space-y-6">
      <div>
        <Button variant="ghost" size="sm" className="-ml-2 mb-2" render={<Link to="/v2"/>}>
          <ArrowLeft className="size-4"/>
          Mes banques
        </Button>
        <h1 className="text-2xl font-semibold tracking-tight">{bank.label}</h1>
        <p className="font-mono text-xs text-muted-foreground">{bank.iban} · code {bank.code}</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Transactions</CardTitle>
          <CardDescription>
            {transactions.length} opération{transactions.length > 1 ? "s" : ""} · solde {formatAmount(total)}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {transactions.length === 0
            ? <p className="py-8 text-center text-sm text-muted-foreground">Aucune transaction sur ce compte.</p>
            : <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Libellé</TableHead>
                    <TableHead>Statut</TableHead>
                    <TableHead className="text-right">Montant</TableHead>
                    <TableHead className="w-0"/>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {transactions.map((transaction, transactionIndex) => (
                    <TableRow key={`${transaction.label}-${transactionIndex}`}>
                      <TableCell className="font-medium">{transaction.label}</TableCell>
                      <TableCell>
                        <Badge variant="outline" className={STATUS_STYLES[transaction.status]}>
                          {transaction.status}
                        </Badge>
                      </TableCell>
                      <TableCell
                        className={`text-right font-mono ${transaction.amount < 0 ? "text-red-600 dark:text-red-400" : ""}`}>
                        {formatAmount(transaction.amount)}
                      </TableCell>
                      <TableCell>
                        {/* Le chemin complet est passé en arguments, pas parcouru. */}
                        <Button
                          variant="ghost"
                          size="icon"
                          title="Statut suivant"
                          onClick={() => app.updateTransactionStatus(index, transactionIndex, nextStatus(transaction.status))}>
                          <RefreshCw className="size-4"/>
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>}
        </CardContent>
      </Card>
    </div>
  );
}