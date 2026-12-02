import { employeeService } from '../services/employeeService'
import { useEmployeeStore } from '../stores/employeeStore'
import { storeToRefs } from 'pinia'

export function useEmployee() {
  const store = useEmployeeStore()

  const {
    employees,
    positions,
    positionCategories,
    totalEmployees,
    currentPage,
    pageSize,
    filters,
    filteredEmployees,
    loading,
    isSaving,
    isSavingPosition,
    formError,
  } = storeToRefs(store)

  return {
    employees,
    positions,
    positionCategories,
    totalEmployees,
    currentPage,
    pageSize,
    filters,
    filteredEmployees,
    loading,
    isSaving,
    isSavingPosition,
    formError,
    fetchEmployees: employeeService.fetchEmployees,
    fetchPositions: employeeService.fetchPositions,
    fetchPositionCategories: employeeService.fetchPositionCategories,
    saveEmployee: employeeService.saveEmployee,
    savePosition: employeeService.savePosition,
    deletePosition: employeeService.deletePosition,
    getPositionsList: employeeService.getPositionsList,
    deleteEmployee: employeeService.deleteEmployee,
    toggleActive: employeeService.toggleActive,
    changePassword: employeeService.changePassword,
  }
}
