import { expect, test } from "bun:test"

import { readConfig } from "./config.ts"
import { SetupError } from "./source.ts"

test("time zone defaults to UTC and site falls back to the origin host", () => {
  const config = readConfig({ KOKUMI_READ_TOKEN: "t", KOKUMI_ORIGIN: "https://www.example.com" })
  expect(config).toEqual({ token: "t", origin: "https://www.example.com", site: "example.com", timeZone: "UTC", forceFixture: false })
})

test("an unknown time zone is a setup error that names the value", () => {
  expect(() => readConfig({ KOKUMI_TIMEZONE: "Mars/Olympus" })).toThrow(SetupError)
  expect(() => readConfig({ KOKUMI_TIMEZONE: "Mars/Olympus" })).toThrow('"Mars/Olympus"')
})

test("no token or KOKUMI_USE_FIXTURE=1 means fixture mode", () => {
  expect(readConfig({}).forceFixture).toBe(true)
  expect(readConfig({ KOKUMI_READ_TOKEN: "t", KOKUMI_USE_FIXTURE: "1" }).forceFixture).toBe(true)
  expect(readConfig({ KOKUMI_TIMEZONE: "Etc/GMT+7" }).timeZone).toBe("Etc/GMT+7")
})
