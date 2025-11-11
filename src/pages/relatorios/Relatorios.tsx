import { useEffect, useState } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { supabase } from '@/lib/supabase'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { useToast } from '@/components/ui/use-toast'
import { formatCurrency, formatDate } from '@/lib/utils'
import { Download, FileText } from 'lucide-react'

/**
 * Interface para relatório de vendas
 */
interface VendaRelatorio {
  data: string
  total: number
  quantidade: number
}

/**
 * Interface para produto mais vendido
 */
interface ProdutoMaisVendido {
  nome: string
  quantidade: number
  total: number
}

/**
 * Página de relatórios
 */
export default function Relatorios() {
  const { restauranteId } = useAuth()
  const [dataInicio, setDataInicio] = useState(
    new Date(new Date().setDate(1)).toISOString().split('T')[0]
  )
  const [dataFim, setDataFim] = useState(
    new Date().toISOString().split('T')[0]
  )
  const [vendas, setVendas] = useState<VendaRelatorio[]>([])
  const [produtosMaisVendidos, setProdutosMaisVendidos] = useState<
    ProdutoMaisVendido[]
  >([])
  const [ocupacaoMesas, setOcupacaoMesas] = useState<any[]>([])
  const [loading, setLoading] = useState(false)
  const { toast } = useToast()

  /**
   * Gera os relatórios
   */
  const gerarRelatorios = async () => {
    if (!restauranteId) return

    setLoading(true)
    try {
      const inicio = new Date(dataInicio)
      inicio.setHours(0, 0, 0, 0)
      const fim = new Date(dataFim)
      fim.setHours(23, 59, 59, 999)

      // Relatório de vendas por período
      const { data: pedidosData } = await supabase
        .from('pedidos')
        .select('valor_total, created_at')
        .eq('restaurante_id', restauranteId)
        .eq('status', 'entregue')
        .gte('created_at', inicio.toISOString())
        .lte('created_at', fim.toISOString())

      // Agrupa por data
      const vendasPorData: Record<string, { total: number; quantidade: number }> =
        {}
      pedidosData?.forEach((pedido) => {
        const data = new Date(pedido.created_at).toISOString().split('T')[0]
        if (!vendasPorData[data]) {
          vendasPorData[data] = { total: 0, quantidade: 0 }
        }
        vendasPorData[data].total += Number(pedido.valor_total)
        vendasPorData[data].quantidade += 1
      })

      setVendas(
        Object.entries(vendasPorData)
          .map(([data, info]) => ({ data, ...info }))
          .sort((a, b) => a.data.localeCompare(b.data))
      )

      // Produtos mais vendidos
      const { data: itensData } = await supabase
        .from('pedido_itens')
        .select(`
          quantidade,
          preco_unitario,
          cardapio(nome)
        `)
        .gte('created_at', inicio.toISOString())
        .lte('created_at', fim.toISOString())

      const produtos: Record<string, { quantidade: number; total: number }> = {}
      itensData?.forEach((item: any) => {
        const nome = item.cardapio?.nome || 'Desconhecido'
        if (!produtos[nome]) {
          produtos[nome] = { quantidade: 0, total: 0 }
        }
        produtos[nome].quantidade += item.quantidade
        produtos[nome].total += Number(item.preco_unitario) * item.quantidade
      })

      setProdutosMaisVendidos(
        Object.entries(produtos)
          .map(([nome, info]) => ({ nome, ...info }))
          .sort((a, b) => b.quantidade - a.quantidade)
          .slice(0, 10)
      )

      // Ocupação de mesas
      const { data: mesasData } = await supabase
        .from('mesas')
        .select('id, numero, status')
        .eq('restaurante_id', restauranteId)

      const ocupacao = mesasData?.map((mesa) => ({
        numero: mesa.numero,
        status: mesa.status,
      })) || []

      setOcupacaoMesas(ocupacao)
    } catch (error: any) {
      toast({
        title: 'Erro ao gerar relatórios',
        description: error.message,
        variant: 'destructive',
      })
    } finally {
      setLoading(false)
    }
  }

  /**
   * Exporta relatório de vendas para CSV
   */
  const exportarVendasCSV = () => {
    const headers = ['Data', 'Quantidade de Pedidos', 'Total (R$)']
    const rows = vendas.map((v) => [
      formatDate(v.data),
      v.quantidade.toString(),
      v.total.toFixed(2),
    ])

    const csv = [headers, ...rows]
      .map((row) => row.join(','))
      .join('\n')

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const link = document.createElement('a')
    link.href = URL.createObjectURL(blob)
    link.download = `vendas_${dataInicio}_${dataFim}.csv`
    link.click()

    toast({
      title: 'Exportado!',
      description: 'Relatório de vendas exportado com sucesso.',
    })
  }

  useEffect(() => {
    if (restauranteId) {
      gerarRelatorios()
    }
  }, [restauranteId])

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Relatórios</h1>
        <p className="text-muted-foreground">
          Visualize e exporte relatórios do restaurante
        </p>
      </div>

      {/* Filtros */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5" />
            Filtros de Período
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label htmlFor="dataInicio">Data Início</Label>
              <Input
                id="dataInicio"
                type="date"
                value={dataInicio}
                onChange={(e) => setDataInicio(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="dataFim">Data Fim</Label>
              <Input
                id="dataFim"
                type="date"
                value={dataFim}
                onChange={(e) => setDataFim(e.target.value)}
              />
            </div>
            <div className="flex items-end">
              <Button onClick={gerarRelatorios} disabled={loading} className="w-full">
                {loading ? 'Gerando...' : 'Gerar Relatórios'}
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Relatório de Vendas */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Vendas por Período</CardTitle>
            <Button
              variant="outline"
              size="sm"
              onClick={exportarVendasCSV}
              disabled={vendas.length === 0}
            >
              <Download className="mr-2 h-4 w-4" />
              Exportar CSV
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Data</TableHead>
                <TableHead>Quantidade de Pedidos</TableHead>
                <TableHead>Total</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {vendas.map((venda) => (
                <TableRow key={venda.data}>
                  <TableCell>{formatDate(venda.data)}</TableCell>
                  <TableCell>{venda.quantidade}</TableCell>
                  <TableCell className="font-semibold">
                    {formatCurrency(venda.total)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          {vendas.length === 0 && (
            <div className="py-12 text-center text-muted-foreground">
              Nenhuma venda no período selecionado.
            </div>
          )}
        </CardContent>
      </Card>

      {/* Produtos Mais Vendidos */}
      <Card>
        <CardHeader>
          <CardTitle>Produtos Mais Vendidos</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Produto</TableHead>
                <TableHead>Quantidade</TableHead>
                <TableHead>Total Vendido</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {produtosMaisVendidos.map((produto, index) => (
                <TableRow key={index}>
                  <TableCell className="font-medium">{produto.nome}</TableCell>
                  <TableCell>{produto.quantidade}</TableCell>
                  <TableCell className="font-semibold">
                    {formatCurrency(produto.total)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          {produtosMaisVendidos.length === 0 && (
            <div className="py-12 text-center text-muted-foreground">
              Nenhum produto vendido no período.
            </div>
          )}
        </CardContent>
      </Card>

      {/* Ocupação de Mesas */}
      <Card>
        <CardHeader>
          <CardTitle>Ocupação de Mesas</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-3">
            <div className="rounded-lg border p-4">
              <p className="text-sm text-muted-foreground">Total de Mesas</p>
              <p className="text-2xl font-bold">{ocupacaoMesas.length}</p>
            </div>
            <div className="rounded-lg border p-4">
              <p className="text-sm text-muted-foreground">Mesas Ocupadas</p>
              <p className="text-2xl font-bold text-red-600">
                {
                  ocupacaoMesas.filter((m) => m.status === 'ocupada').length
                }
              </p>
            </div>
            <div className="rounded-lg border p-4">
              <p className="text-sm text-muted-foreground">Mesas Livres</p>
              <p className="text-2xl font-bold text-green-600">
                {ocupacaoMesas.filter((m) => m.status === 'livre').length}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

