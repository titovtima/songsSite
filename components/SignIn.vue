<template>
  <ModalWindow :show="show" v-on:update:show="(newShow) => $emit('update:show', newShow)"
    @cancel="oncancel" @confirm="onconfirm" fixed-size>
    <template #title>
      <span @click="register = false" style="cursor: pointer;"
        :style="{'text-decoration': register ? 'none' : 'underline'}">Войти</span>
      <span @click="register = true" style="cursor: pointer; margin-left: 2rem;" 
        :style="{'text-decoration': register ? 'underline' : 'none'}">Зарегистрироваться</span>
    </template>
    <div v-if="register" style="display: grid;"
        :style="{ 'grid-template-columns': isMobile ? 'max-content' : 'max-content auto', gap: isMobile ? '0' : '0.5rem' }">
      <label>
        Имя пользователя
      </label>
      <input ref="username_reg" type="text" autocomplete="username"/>
      <label>
        Email
      </label>
      <input ref="email_reg" type="email" autocomplete="email"/>
      <label>
        Пароль
      </label>
      <input ref="password_reg" type="password" autocomplete="password"/>
    </div>
    <div v-else-if="passwordRecovery">
      Введите почту или имя пользователя
      <br/>
      <label>
        Имя пользователя
        <br v-if="isMobile"/>
        <input ref="username_recovery" type="text" autocomplete="username"/>
      </label>
      <br/>
      <label>
        Email
        <br v-if="isMobile"/>
        <input ref="email_recovery" type="email" autocomplete="email"/>
      </label>
    </div>
    <div v-else>
      <label>
        Имя пользователя
        <br v-if="isMobile"/>
        <input ref="username_login" type="text" autocomplete="username"/>
      </label>
      <br v-if="isMobile"/>
      <label>
        Пароль
        <br v-if="isMobile"/>
        <input ref="password_login" type="password" autocomplete="password"/>
      </label>
      <div>
        <span style="cursor: pointer;" @click="passwordRecovery = true;">
          Не помню пароль
        </span>
      </div>
    </div>
    <template #buttons>
      <button v-if="register" class="modal-button" @click.prevent="onconfirm">Зарегистрироваться</button>
      <button v-else-if="passwordRecovery" class="modal-button" @click.prevent="onconfirm">Восстановить пароль</button>
      <button v-else class="modal-button" @click.prevent="onconfirm">Войти</button>
      <button class="modal-button" @click="oncancel">Назад</button>
    </template>
  </ModalWindow>
</template>

<script setup lang="ts">
const props = defineProps(['show']);
const emit = defineEmits(['update:show']);

const {isMobile} = useDevice();

const username_login: Ref<any> = ref(null);
const password_login: Ref<any> = ref(null);
const username_reg: Ref<any> = ref(null);
const email_reg: Ref<any> = ref(null);
const password_reg: Ref<any> = ref(null);
const username_recovery: Ref<any> = ref(null);
const email_recovery: Ref<any> = ref(null);

const register: Ref<boolean> = ref(false);
const passwordRecovery: Ref<boolean> = ref(false);

async function onconfirm() {
  if (register.value) {
    let username = username_reg.value.value.trim();
    let password = password_reg.value.value.trim();
    apiRequests.register(username, email_reg.value.value.trim(), password)
      .then(async () => {
        await apiRequests.login(username, password)
          .then(() => { window.location.reload(); })
          .catch(() => { alert('Ошибка входа после успешной регистрации. Попробуйте войти ещё раз'); });
      })
      .catch(response => {
        if (response == 1) {
          alert('Имя пользователя должно содержать от 3 до 64 символов\na-zA-Zа-яА-Я0-9_.@-\n' +
                'Пароль должен сожержать от 6 до 128 символов\na-zA-Zа-яА-Я0-9_#?!@$%^&*-');
        } else if (response == 2) {
          alert('Такое имя пользователя уже занято');
        } else {
          alert('Ошибка регистрации. Можете попробовать ещё раз');
        }
      })
  } else if (passwordRecovery.value) {
    let username = username_recovery.value.value;
    let email = email_recovery.value.value;
    if (!username && !email) {
      alert('Укажите имя пользователя или email')
    } else {
      apiRequests.passwordRecovery(username, email).then(() => {
        alert('Письмо для восстановления пароля отправлено');
        passwordRecovery.value = false;
      }).catch(response => {
        if (response.statusCode && response.statusCode == 400) {
          alert('Пользователей с указанными данными не найдено');
        } else {
          alert('Ошибка восстановления пароля. Попробуйте ещё раз');
        }
      });
    }
  } else {
    apiRequests.login(username_login.value.value.trim(), password_login.value.value.trim())
      .then(() => {
        window.location.reload();
      })
      .catch(() => { alert('Не удалось войти'); });
  }
}

function oncancel() {
  passwordRecovery.value = false;
  emit('update:show', false);
}
</script>

<style scoped>
input {
  border-radius: 0.2rem;
  border: black solid 1px;
}
</style>
