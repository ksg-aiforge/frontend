import React from 'react';
import {
  ComplianceEditor,
  ComplianceValue,
} from '../../../../../compliance-editor/compliance-editor';

export interface ComplianceCellProps {
  value?: ComplianceValue[];
  onChange?: (value: ComplianceValue[]) => void;
  id: string;
  onClearSelection?: () => void;
}

export const ComplianceCell = React.forwardRef<
  HTMLDivElement,
  ComplianceCellProps
>(({ value = [], onChange, onClearSelection }, ref) => {
  // id не используется: компонент интерактивный только за счет value/onChange.
  return (
    <ComplianceEditor
      ref={ref}
      value={value}
      onChange={onChange}
      onClearSelection={onClearSelection}
    />
  );
});
