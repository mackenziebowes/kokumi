import { Bar, BarChart, XAxis, YAxis } from "recharts"

import type { AgentRow } from "@/lib/aggregate.ts"
import { formatNumber } from "@/lib/format.ts"
import { Badge } from "@/components/ui/badge"
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { TabsContent } from "@/components/ui/tabs"

const agentChartConfig = {
  hits: { label: "Hits", color: "var(--foreground)" },
} satisfies ChartConfig

export function AgentPanel({ products }: { products: AgentRow[] }) {
  const agentRows = products.map((row) => ({
    name: `${row.product}, ${row.status}`,
    hits: row.n,
  }))

  return (
    <TabsContent value="agents" className="flex flex-col gap-4 px-4 lg:px-6">
      <p className="text-sm text-muted-foreground">
        Verified means the IP was on the operator's published list. Claimed means the user agent named them and the IP did not.
      </p>
      <div className="overflow-hidden rounded-lg border p-4">
        <ChartContainer
          config={agentChartConfig}
          className="aspect-auto w-full"
          style={{ height: Math.max(180, agentRows.length * 32) }}
        >
          <BarChart data={agentRows} layout="vertical" margin={{ left: 8, right: 16 }}>
            <XAxis type="number" hide />
            <YAxis
              type="category"
              dataKey="name"
              width={176}
              tickLine={false}
              axisLine={false}
            />
            <ChartTooltip cursor={false} content={<ChartTooltipContent />} />
            <Bar dataKey="hits" fill="var(--color-hits)" radius={4} />
          </BarChart>
        </ChartContainer>
      </div>
      <div className="overflow-hidden rounded-lg border">
        <Table>
          <TableHeader className="bg-muted">
            <TableRow>
              <TableHead>Operator</TableHead>
              <TableHead>Product</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Hits</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {products.length ? (
              products.map((row) => (
                <TableRow key={`${row.status}-${row.operator}-${row.product}`}>
                  <TableCell>{row.operator}</TableCell>
                  <TableCell>{row.product}</TableCell>
                  <TableCell>
                    <Badge variant="outline">{row.status === "verified" ? "Verified" : "Claimed"}</Badge>
                  </TableCell>
                  <TableCell className="text-right tabular-nums">{formatNumber(row.n)}</TableCell>
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={4} className="h-24 text-center">
                  No agent rows in this response.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
    </TabsContent>
  )
}
