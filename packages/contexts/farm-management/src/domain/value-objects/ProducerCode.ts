import { ValueObject, ok, err } from '@meteotrack/shared-kernel';
import type { Result } from '@meteotrack/shared-kernel';

interface ProducerCodeProps {
  readonly code: string;
}

export class ProducerCodeVO extends ValueObject<ProducerCodeProps> {
  private static readonly CODE_REGEX = /^\d{9}$/;

  private constructor(props: ProducerCodeProps) {
    super(props);
  }

  static create(code: string): Result<ProducerCodeVO, string> {
    const trimmed = code.trim();

    if (!ProducerCodeVO.CODE_REGEX.test(trimmed)) {
      return err('Producer code must be exactly 9 digits');
    }

    return ok(new ProducerCodeVO({ code: trimmed }));
  }

  static fromGmlFilename(filename: string): Result<ProducerCodeVO, string> {
    const match = filename.match(/^(\d{9})-PLA/);

    if (!match) {
      return err('Cannot extract producer code from filename');
    }

    return ProducerCodeVO.create(match[1]!);
  }

  get code(): string {
    return this.props.code;
  }
}
