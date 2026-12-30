import {
  Table,
  TableBody,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { TemplateRow } from "@/features/template/components/TemplateRow";
import type { Template } from "@/features/template/types";

type Props = { templates: Template[] };

export function TemplateList({ templates }: Props) {
  if (templates.length === 0) {
    return (
      <p className="text-muted-foreground mt-6 text-sm">
        등록한 템플릿이 없습니다.
      </p>
    );
  }

  return (
    <div className="mt-6">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>이름</TableHead>
            <TableHead>생성일</TableHead>
            <TableHead>가격</TableHead>
            <TableHead>소개 문구</TableHead>
            <TableHead>공개 설정</TableHead>
            <TableHead />
          </TableRow>
        </TableHeader>
        <TableBody>
          {templates.map((template) => (
            <TemplateRow key={template.id} template={template} />
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
