import { Model, DataTypes, Optional } from 'sequelize';
import sequelize from '../config/database';
import Decimal from 'decimal.js';

/**
 * Ledger entry types
 */
export enum LedgerType {
  INTEREST = 'INTEREST',
  OTHER = 'OTHER'
}

/**
 * Ledger attributes interface
 */
interface LedgerAttributes {
  id: number;
  walletId: number;
  amount: string; // Stored as string to maintain precision
  type: LedgerType;
  description: string | null;
  transactionDate: Date;
  createdAt: Date;
}

/**
 * Optional attributes for ledger creation
 */
interface LedgerCreationAttributes extends Optional<LedgerAttributes, 'id' | 'description' | 'transactionDate' | 'createdAt'> {}

/**
 * Ledger model representing transaction history
 */
class Ledger extends Model<LedgerAttributes, LedgerCreationAttributes> implements LedgerAttributes {
  public id!: number;
  public walletId!: number;
  public amount!: string;
  public type!: LedgerType;
  public description!: string | null;
  public transactionDate!: Date;
  public readonly createdAt!: Date;

  /**
   * Get amount as Decimal for precise calculations
   */
  public getAmountAsDecimal(): Decimal {
    return new Decimal(this.amount);
  }
}

Ledger.init(
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true
    },
    walletId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: 'Wallets',
        key: 'id'
      }
    },
    amount: {
      type: DataTypes.DECIMAL(20, 8),
      allowNull: false,
      validate: {
        isDecimal: true
      }
    },
    type: {
      type: DataTypes.ENUM(...Object.values(LedgerType)),
      allowNull: false
    },
    description: {
      type: DataTypes.STRING(500),
      allowNull: true
    },
    transactionDate: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW
    },
    createdAt: {
      type: DataTypes.DATE,
      allowNull: false
    }
  },
  {
    sequelize,
    tableName: 'Ledgers',
    timestamps: true,
    updatedAt: false // Ledger entries are immutable
  }
);

export default Ledger;