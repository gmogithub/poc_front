import {Link, useParams} from "@tanstack/react-router";
import {ArrowLeft, RefreshCw} from "lucide-react";
import {useApp} from "@/store/appSyncStore.ts";
import {AppLoading} from "@/components/AppLoading.tsx";
import {formatAmount, nextStatus, STATUS_STYLES} from "@/lib/transaction.ts";
import {Badge} from "@/components/ui/badge.tsx";
import {Button} from "@/components/ui/button.tsx";
import {Card, CardContent, CardDescription, CardHeader, CardTitle} from "@/components/ui/card.tsx";
import {Table, TableBody, TableCell, TableHead, TableHeader, TableRow} from "@/components/ui/table.tsx";

/** Détail d'une banque : ses transactions, éditables via le handler enfant. */
export function BankTransactionsPage() {
  const {bankIndex} = useParams({from: "/v1/banks/$bankIndex"});
  const app = useApp();

  if (app === null) {
    return <AppLoading/>;
  }

  const bankHandler = app.currentUser().banks().at(Number(bankIndex));
  const bank = bankHandler.get();

  // Index hors bornes (URL bidouillée, banque supprimée) : le handler renvoie null.
  if (bank === null) {
    return (
      <div className="space-y-4">
        <p className="text-sm text-muted-foreground">Cette banque n'existe pas (ou plus).</p>
        <Button variant="outline" size="sm" render={<Link to="/v1"/>}>
          <ArrowLeft className="size-4"/>
          Retour aux banques
        </Button>
      </div>
    );
  }

  const transactions = bankHandler.transactions();
  const total = transactions.list().reduce((sum, transaction) => sum + transaction.amount, 0);

  return (
    <div className="space-y-6">
      <div>
        <Button variant="ghost" size="sm" className="-ml-2 mb-2" render={<Link to="/v1"/>}>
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
            {transactions.count()} opération{transactions.count() > 1 ? "s" : ""} · solde {formatAmount(total)}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {transactions.count() === 0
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
                  {transactions.list().map((transaction, index) => (
                    <TableRow key={`${transaction.label}-${index}`}>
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
                        {/* Écriture ciblée : le handler d'item réécrit la liste, le store notifie React. */}
                        <Button
                          variant="ghost"
                          size="icon"
                          title="Statut suivant"
                          onClick={() => transactions.at(index).updateStatus(nextStatus(transaction.status))}>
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