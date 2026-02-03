'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('Ledgers', {
      id: {
        allowNull: false,
        autoIncrement: true,
        primaryKey: true,
        type: Sequelize.INTEGER
      },
      walletId: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: {
          model: 'Wallets',
          key: 'id'
        },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
        comment: 'Foreign key reference to the wallet'
      },
      amount: {
        type: Sequelize.DECIMAL(20, 8),
        allowNull: false,
        comment: 'Transaction amount with 8 decimal places'
      },
      type: {
        type: Sequelize.ENUM('INTEREST', 'OTHER'),
        allowNull: false,
        comment: 'Type of ledger entry'
      },
      description: {
        type: Sequelize.STRING(500),
        allowNull: true,
        comment: 'Optional description of the transaction'
      },
      transactionDate: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
        comment: 'Date when the transaction occurred'
      },
      createdAt: {
        allowNull: false,
        type: Sequelize.DATE,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP')
      }
    });

    // Add indexes for common queries
    await queryInterface.addIndex('Ledgers', ['walletId'], {
      name: 'ledgers_wallet_id_index'
    });

    await queryInterface.addIndex('Ledgers', ['type'], {
      name: 'ledgers_type_index'
    });

    await queryInterface.addIndex('Ledgers', ['transactionDate'], {
      name: 'ledgers_transaction_date_index'
    });
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.dropTable('Ledgers');
  }
};