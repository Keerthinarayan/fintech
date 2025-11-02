const { appDb } = require('../config/supabase');
const { v4: uuidv4 } = require('uuid');

/**
 * Bank Account Controller
 * Handles bank account operations using Supabase Application Database
 */

/**
 * Add a new bank account
 * POST /api/add-account
 * Body: { userid, bank_name, ifsc_code, account_type }
 */
const addBankAccount = async (req, res) => {
  try {
    const { userid, bank_name, ifsc_code, account_type } = req.body;

    // Validate required fields
    if (!userid || !bank_name || !ifsc_code || !account_type) {
      return res.status(400).json({
        success: false,
        message: 'Missing required fields',
        required: ['userid', 'bank_name', 'ifsc_code', 'account_type'],
        received: { userid, bank_name, ifsc_code, account_type }
      });
    }

    // Validate account type
    const validAccountTypes = ['savings', 'current', 'salary'];
    if (!validAccountTypes.includes(account_type.toLowerCase())) {
      return res.status(400).json({
        success: false,
        message: 'Invalid account type',
        validTypes: validAccountTypes
      });
    }

    // Check if user exists and get user details
    const { data: userExists, error: userCheckError } = await appDb
      .from('users')
      .select('user_id, full_name')
      .eq('user_id', userid)
      .single();

    if (userCheckError || !userExists) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    // Generate a dummy account number UUID for now (in production, this would come from bank integration)
    const accountNumber = uuidv4();

    // Prepare bank account data according to the schema
    const bankAccountData = {
      user_id: userid,
      account_number: accountNumber,
      ifsc_code: ifsc_code.toUpperCase(),
      account_type: account_type.toLowerCase(),
      bank_name: bank_name
    };

    // Insert the bank account
    const { data: newAccount, error: insertError } = await appDb
      .from('linkedbankaccounts')
      .insert([bankAccountData])
      .select()

    if (insertError) {
      console.error('Error inserting bank account:', insertError);
      return res.status(400).json({
        success: false,
        message: 'Failed to add bank account',
        error: insertError.message
      });
    }

    // Get the first inserted record
    const insertedAccount = newAccount && newAccount.length > 0 ? newAccount[0] : null;

    if (!insertedAccount) {
      return res.status(400).json({
        success: false,
        message: 'Failed to add bank account - no data returned'
      });
    }

    res.status(201).json({
      success: true,
      message: 'Bank account added successfully',
      data: {
        link_id: insertedAccount.link_id,
        bank_name: insertedAccount.bank_name,
        account_number: insertedAccount.account_number,
        ifsc_code: insertedAccount.ifsc_code,
        account_type: insertedAccount.account_type
      }
    });

  } catch (error) {
    console.error('Error adding bank account:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: error.message
    });
  }
};

/**
 * Get user's bank accounts
 * GET /api/bank-accounts/:userId
 */
const getBankAccounts = async (req, res) => {
  try {
    const { userId } = req.params;

    const { data: bankAccounts, error } = await appDb
      .from('linkedbankaccounts')
      .select(`
        link_id,
        user_id,
        account_number,
        ifsc_code,
        account_type,
        bank_name
      `)
      .eq('user_id', userId);

    if (error) {
      return res.status(400).json({
        success: false,
        message: 'Failed to fetch bank accounts',
        error: error.message
      });
    }

    res.json({
      success: true,
      data: bankAccounts || [],
      count: bankAccounts ? bankAccounts.length : 0
    });

  } catch (error) {
    console.error('Error fetching bank accounts:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: error.message
    });
  }
};

/**
 * Remove/delete a bank account
 * DELETE /api/bank-accounts/:linkId
 */
const removeBankAccount = async (req, res) => {
  try {
    const { linkId } = req.params;
    const { userId } = req.body; // Get userId from request body for security

    // Find the account to remove
    const { data: account, error: findError } = await appDb
      .from('linkedbankaccounts')
      .select('*')
      .eq('link_id', linkId)
      .single();

    if (findError || !account) {
      return res.status(404).json({
        success: false,
        message: 'Bank account not found'
      });
    }

    // Verify the account belongs to the user (if userId provided)
    if (userId && account.user_id !== userId) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to remove this account'
      });
    }

    // Delete the account record
    const { error: deleteError } = await appDb
      .from('linkedbankaccounts')
      .delete()
      .eq('link_id', linkId);

    if (deleteError) {
      return res.status(400).json({
        success: false,
        message: 'Failed to remove bank account',
        error: deleteError.message
      });
    }

    res.json({
      success: true,
      message: 'Bank account removed successfully',
      data: {
        link_id: linkId,
        status: 'deleted'
      }
    });

  } catch (error) {
    console.error('Error removing bank account:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: error.message
    });
  }
};

module.exports = {
  addBankAccount,
  getBankAccounts,
  removeBankAccount
};