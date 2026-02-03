import Wallet from './Wallet';
import Ledger from './Ledger';

/**
 * Define model associations
 */
Wallet.hasMany(Ledger, {
  foreignKey: 'walletId',
  as: 'ledgers'
});

Ledger.belongsTo(Wallet, {
  foreignKey: 'walletId',
  as: 'wallet'
});

export { Wallet, Ledger };