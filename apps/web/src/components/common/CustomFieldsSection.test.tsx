import { describe, it, expect, vi } from "vitest"
import { render, screen, fireEvent } from "@testing-library/react"
import { CustomFieldsSection } from "./CustomFieldsSection"

vi.mock("@/api/meta.api", () => ({
  useTenantFields: () => ({
    data: [
      { fieldId: "1", fieldName: "bonus", fieldType: "NUMBER", validationRules: { label: "Bonus" }, refTableId: null },
      { fieldId: "2", fieldName: "startDate", fieldType: "DATE", validationRules: { label: "Start Date" }, refTableId: null },
      { fieldId: "3", fieldName: "department", fieldType: "SELECT", validationRules: { label: "Department" }, refTableId: "REF_DEPARTMENT" },
      { fieldId: "4", fieldName: "active", fieldType: "BOOLEAN", validationRules: { label: "Active" }, refTableId: null },
      { fieldId: "5", fieldName: "notes", fieldType: "TEXT", validationRules: { label: "Notes" }, refTableId: null },
    ],
    isLoading: false,
  }),
}))

vi.mock("@/api/reference.api", () => ({
  useReferenceValues: () => ({
    data: [{ refCode: "d1", refLabelKey: "IT" }, { refCode: "d2", refLabelKey: "HR" }],
    isLoading: false,
  }),
}))

describe("CustomFieldsSection", () => {
  it("renders all field types", () => {
    render(
      <CustomFieldsSection
        entityType="CONTRACT"
        values={{}}
        onChange={() => {}}
      />
    )
    expect(screen.getByText(/bonus/i)).toBeInTheDocument()
    expect(screen.getByText(/start date/i)).toBeInTheDocument()
    expect(screen.getByText(/department/i)).toBeInTheDocument()
    expect(screen.getByText(/active/i)).toBeInTheDocument()
    expect(screen.getByText(/notes/i)).toBeInTheDocument()
  })

  it("calls onChange when number input changes", () => {
    const onChange = vi.fn()
    render(
      <CustomFieldsSection
        entityType="CONTRACT"
        values={{}}
        onChange={onChange}
      />
    )
    const numberInput = screen.getByRole("spinbutton")
    fireEvent.change(numberInput, { target: { value: "1000" } })
    expect(onChange).toHaveBeenCalledWith("bonus", 1000)
  })
})
