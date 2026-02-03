import { Model, DataTypes, Optional } from 'sequelize';
import sequelize from '../config/database';
import Decimal from 'decimal.js';

/**
 * Wallet attributes interface
 */
interface WalletAttributes {
  id: number;
  userId: number;
  balance: string; // Stored as string to maintain precision
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Optional attributes for wallet creation (id is auto-generated)
 */
interface WalletCreationAttributes extends Optional<WalletAttributes, 'id' | 'balance' | 'createdAt' | 'updatedAt'> {}

/**
 * Wallet model representing user wallets with precise balance tracking
 */
class Wallet extends Model<WalletAttributes, WalletCreationAttributes> implements WalletAttributes {
  public id!: number;
  public userId!: number;
  public balance!: string;
  public readonly createdAt!: Date;
  public readonly updatedAt!: Date;

  /**
   * Get balance as Decimal for precise calculations
   */
  public getBalanceAsDecimal(): Decimal {
    return new Decimal(this.balance);
  }

  /**
   * Set balance from Decimal value
   */
  public setBalanceFromDecimal(value: Decimal): void {
    this.balance = value.toFixed(8);
  }
}

Wallet.init(
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true
    },
    userId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      validate: {
        isInt: true,
        min: 1
      }
    },
    balance: {
      type: DataTypes.DECIMAL(20, 8),
      allowNull: false,
      defaultValue: '0.00000000',
      validate: {
        isDecimal: true,
        min: 0
      }
    },
    createdAt: {
      type: DataTypes.DATE,
      allowNull: false
    },
    updatedAt: {
      type: DataTypes.DATE,
      allowNull: false
    }
  },
  {
    sequelize,
    tableName: 'Wallets',
    timestamps: true
  }
);

export default Wallet;