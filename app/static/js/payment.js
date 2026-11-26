document.addEventListener('DOMContentLoaded', () => {
    const submitButton = document.getElementById('submitPayment');
    const numberInput = document.getElementById('number');
    const amountInput = document.getElementById('amount');

    if (!submitButton || !numberInput || !amountInput) {
        return;
    }

    const showModal = (id) => {
        const modal = document.getElementById(id);
        if (!modal) return;
        modal.classList.remove('hidden');
        modal.classList.add('grid');
        document.body.style.overflow = 'hidden';
    };

    const hideModal = (id) => {
        const modal = document.getElementById(id);
        if (!modal) return;
        modal.classList.add('hidden');
        modal.classList.remove('grid');

        if (!document.querySelector('.portfolio-modal.grid')) {
            document.body.style.overflow = '';
        }
    };

    const csrfToken = () => {
        const tokenInput = document.querySelector('[name=csrfmiddlewaretoken]');
        return tokenInput ? tokenInput.value : '';
    };

    const resetSubmitButton = () => {
        submitButton.textContent = 'Submit';
        submitButton.disabled = false;
    };

    const runProgress = (barId, modalId) => {
        const progressBar = document.getElementById(barId);
        if (!progressBar) return;

        let progress = 100;
        progressBar.style.width = '100%';

        const interval = window.setInterval(() => {
            progress -= 1;
            progressBar.style.width = `${Math.max(progress, 0)}%`;

            if (progress <= 0) {
                window.clearInterval(interval);
                hideModal(modalId);
                progressBar.style.width = '100%';
            }
        }, 80);
    };

    const handlePaymentError = (message) => {
        const errorMessage = document.getElementById('errorMessage');
        if (errorMessage) {
            errorMessage.textContent = message || 'There was an error processing your payment.';
        }

        hideModal('modalTwo');
        hideModal('waitingModal');
        showModal('errorModal');
        runProgress('errorProgressBar', 'errorModal');
        resetSubmitButton();
    };

    const handlePaymentSuccess = (message) => {
        const successMessage = document.getElementById('successMessage');
        if (successMessage) {
            successMessage.textContent = message || 'Payment made successfully. Thank you for your support.';
        }

        hideModal('modalTwo');
        hideModal('waitingModal');
        showModal('successModal');
        runProgress('successProgressBar', 'successModal');
        resetSubmitButton();
    };

    const checkPaymentStatus = async (transactionId) => {
        let retries = 20;

        while (retries > 0) {
            try {
                const response = await fetch(`/check_payment?user_id=${encodeURIComponent(transactionId)}`);
                const data = await response.json();

                if (data.status === 200) {
                    handlePaymentSuccess(data.message);
                    return;
                }

                if (data.status !== 202) {
                    handlePaymentError(data.message);
                    return;
                }
            } catch (error) {
                handlePaymentError('An error occurred while checking payment status.');
                return;
            }

            retries -= 1;
            await new Promise((resolve) => window.setTimeout(resolve, 1000));
        }

        handlePaymentError('You did not interact with the STK push within the specified time.');
    };

    submitButton.addEventListener('click', async (event) => {
        event.preventDefault();

        const number = numberInput.value.trim();
        const amount = amountInput.value.trim();

        if (!number || !amount) {
            handlePaymentError('Please enter a valid phone number and amount.');
            return;
        }

        if (!/^2547\d{8}$/.test(number)) {
            handlePaymentError('Use the correct Safaricom format, for example 254712345678.');
            return;
        }

        const waitingMessage = document.getElementById('waitingMessage');
        if (waitingMessage) {
            waitingMessage.textContent = 'Sending the STK push to your phone. Please wait...';
        }

        submitButton.textContent = 'Initiating Payment...';
        submitButton.disabled = true;

        try {
            const response = await fetch('/buy_me_coffee/', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'X-CSRFToken': csrfToken()
                },
                body: JSON.stringify({ number, amount })
            });

            const data = await response.json();

            if (data.status === 200 && data.id) {
                hideModal('modalTwo');
                if (waitingMessage) {
                    waitingMessage.textContent = data.message || 'STK push sent. Check your phone and enter your M-Pesa PIN.';
                }
                showModal('waitingModal');
                resetSubmitButton();
                await checkPaymentStatus(data.id);
                return;
            }

            handlePaymentError(data.message || 'There was an error while initiating payment.');
        } catch (error) {
            handlePaymentError('Internal server error. Please try again later.');
        }
    });
});
