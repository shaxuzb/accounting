import { Modal } from "antd";
import { useTranslation } from "react-i18next";
import PayrollEmployeeDetailPage from "./PayrollEmployeeDetailPage";

interface EmployeeCardModalProps {
  open: boolean;
  id: number;
  onClose: () => void;
}

/**
 * The employee's card, opened in place from a field (1C: «Сотрудники организации» with its
 * «Кадровые данные»): the same card as the employee's page — the person, the jobs, the history,
 * the pay and the work time — without leaving the document.
 */
export default function EmployeeCardModal({ open, id, onClose }: EmployeeCardModalProps) {
  const { t } = useTranslation();
  return (
    <Modal open={open} onCancel={onClose} footer={null} width={1100} title={t("hr.employees.cardTitle")} destroyOnHidden>
      <div className="max-h-[75vh] overflow-y-auto overflow-x-hidden pr-1">
        <PayrollEmployeeDetailPage employeeId={id} />
      </div>
    </Modal>
  );
}
