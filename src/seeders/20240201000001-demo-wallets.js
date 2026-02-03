'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    // Create sample wallets for testing
    await queryInterface.bulkInsert('Wallets', [
      {
        userId: 1,
        balance: '1000.00000000',
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        userId: 2,
        balance: '5000.50000000',
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        userId: 3,
        balance: '0.00000000',
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        userId: 4,
        balance: '100000.00000000',
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        userId: 5,
        balance: '0.01000000',
        createdAt: new Date(),
        updatedAt: new Date()
      }
    ], {});
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.bulkDelete('Wallets', null, {});
  }
};