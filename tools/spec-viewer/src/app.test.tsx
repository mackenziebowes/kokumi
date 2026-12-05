import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { createAgent } from "@ui-sdk/react/agent"
import { expect, test } from "vitest"
import { App } from "./app.tsx"
import { buildCorpus } from "./domain/corpus.ts"

const fixtureDocs = buildCorpus({
  "./alpha-jbtd.md": "# Fractal JTBD-Grid: Alpha\n\nNode one text.\n\nNode two text.",
  "./alpha-ladders.md": "# The Ladder Results: Alpha\n\nLadder step one.\n\nLadder step two.",
})

test("an agent can discover and drive every viewer control", async () => {
  const agent = createAgent()
  render(<App docs={fixtureDocs} />)

  const components = agent
    .snapshot()
    .filter((entry) => !entry.offPage && entry.component !== "more")

  for (const entry of components) {
    expect(entry.label, `${entry.component} ${entry.ref} has no label`).toBeTruthy()
  }

  const labels = components.map((entry) => entry.label)
  for (const required of [
    "Document",
    "Document filter",
    "Previous doc",
    "Previous node",
    "Fewer nodes",
    "More nodes",
    "Next node",
    "Next doc",
    "Reset progress",
  ]) {
    expect(labels, `${required} missing from snapshot`).toContain(required)
  }

  const res = await agent.act({
    steps: [
      { ref: "Next node", action: "press" },
      { ref: "More nodes", action: "press" },
      { ref: "Document filter", action: "setValue", args: ["Ladders"] },
    ],
  })
  expect(res.ok, res.error?.message).toBe(true)
  expect(screen.getByText("2 nodes")).toBeTruthy()
  expect(screen.getByRole("heading", { level: 1 }).textContent).toContain("The Ladder Results: Alpha")
})

test("arrow keys adjust node progression and visual density", async () => {
  const user = userEvent.setup()
  render(<App docs={fixtureDocs} />)

  expect(screen.getByText("1 / 3")).toBeTruthy()
  expect(screen.getByText("1 node")).toBeTruthy()

  await user.keyboard("{ArrowRight}")
  expect(screen.getByText("2 / 3")).toBeTruthy()
  expect(screen.getByText("Node one text.")).toBeTruthy()

  await user.keyboard("{ArrowUp}{ArrowUp}")
  expect(screen.getByText("3 nodes")).toBeTruthy()
  expect(screen.getByText("Node two text.")).toBeTruthy()

  await user.keyboard("{ArrowDown}")
  expect(screen.getByText("2 nodes")).toBeTruthy()

  await user.keyboard("{ArrowLeft}")
  expect(screen.getByText("1 / 3")).toBeTruthy()
})
