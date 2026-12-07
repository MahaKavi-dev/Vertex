import { expect, test, type Page, type TestInfo } from "@playwright/test";
import { PNG } from "pngjs";

const experimentIds = [
  "horizontal_projectile",
  "angled_projectile",
  "vertical_throw",
  "elevated_projectile",
  "falling_object",
  "constant_force",
  "different_masses",
  "opposing_forces",
  "frictionless_incline",
  "incline_with_friction",
  "critical_angle",
  "work_done",
  "potential_to_kinetic",
  "spring_potential",
  "elastic_collision",
  "inelastic_collision",
  "ball_vs_wall",
  "uniform_circular_motion",
  "rotational_motion",
  "torque_and_balance",
  "lever_experiment",
  "spring_mass_oscillator",
  "simple_pendulum",
  "damped_oscillation",
  "wave_motion",
];

async function saveAndCheckCanvas(page: Page, testInfo: TestInfo, fileName: string) {
  const canvas = page.locator("canvas").first();
  await expect(canvas).toBeVisible();
  const dimensions = await canvas.evaluate((element) => ({
    width: element.width,
    height: element.height,
  }));
  expect(dimensions.width).toBeGreaterThan(0);
  expect(dimensions.height).toBeGreaterThan(0);

  const screenshot = await canvas.screenshot({ path: testInfo.outputPath(fileName) });
  const png = PNG.sync.read(screenshot);
  const colors = new Set<string>();
  const stride = Math.max(1, Math.floor(Math.min(png.width, png.height) / 80));
  for (let y = 0; y < png.height; y += stride) {
    for (let x = 0; x < png.width; x += stride) {
      const offset = (png.width * y + x) * 4;
      colors.add(`${png.data[offset]},${png.data[offset + 1]},${png.data[offset + 2]}`);
    }
  }
  expect(colors.size, "the rendered WebGL canvas should contain scene pixels").toBeGreaterThan(8);
}

async function expectFiniteTelemetry(page: Page) {
  const telemetry = page.getByTestId("live-telemetry");
  await expect(telemetry).toHaveAttribute("data-non-finite", "false");
  const text = await telemetry.innerText();
  expect(text).not.toMatch(/\b(?:NaN|Infinity)\b/i);
}

for (const experimentId of experimentIds) {
  test(`${experimentId}: default and an extreme setting render and run`, async ({ page }, testInfo) => {
    const consoleErrors: string[] = [];
    page.on("console", (message) => {
      if (message.type() === "error") consoleErrors.push(message.text());
    });
    page.on("pageerror", (error) => consoleErrors.push(error.message));

    await page.goto(`/physics/lab?experiment=${experimentId}`);
    await expect(page.getByRole("combobox", { name: "Select experiment" })).toHaveValue(experimentId);
    await expect(page.locator("canvas").first()).toBeVisible();

    await page.getByRole("button", { name: "Run simulation" }).click();
    await page.waitForTimeout(250);
    await expectFiniteTelemetry(page);
    await saveAndCheckCanvas(page, testInfo, `${experimentId}-default.png`);

    const pauseButton = page.getByRole("button", { name: "Pause simulation" });
    const editableInputs = page.locator(
      '.generic-config-inputs input[type="number"]:not([readonly]):not([disabled])',
    );
    await expect.poll(async () =>
      (await pauseButton.isVisible()) || (await editableInputs.first().isEnabled()),
    ).toBe(true);
    if (await pauseButton.isVisible()) await pauseButton.click();
    await expect(editableInputs.first()).toBeEnabled({ timeout: 30_000 });
    const inputCount = await editableInputs.count();
    expect(inputCount, "each experiment should expose an editable setting").toBeGreaterThan(0);

    const extremeInput = editableInputs.first();
    const currentValue = Number(await extremeInput.inputValue());
    const firstMinimum = await extremeInput.getAttribute("min");
    const firstMaximum = await extremeInput.getAttribute("max");
    const extremeValue =
      firstMinimum !== null && Number(firstMinimum) !== currentValue
        ? firstMinimum
        : firstMaximum;
    if (extremeValue === null) throw new Error("The editable setting has no distinct range bound.");
    await extremeInput.fill(extremeValue);

    await expect(page.getByRole("status").filter({ hasText: "Settings changed" })).toBeVisible();

    await page.getByRole("button", { name: "Run simulation" }).click();
    await page.waitForTimeout(250);
    await expectFiniteTelemetry(page);
    await saveAndCheckCanvas(page, testInfo, `${experimentId}-extreme.png`);

    expect(consoleErrors, `${experimentId} should not log browser errors`).toEqual([]);
  });
}
