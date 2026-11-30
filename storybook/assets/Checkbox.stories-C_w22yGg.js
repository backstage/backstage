import{j as e,p as m}from"./iframe-DIzYURGG.js";import{T as l}from"./TestRouter-Bg0HDilP.js";import{C as r}from"./Checkbox-2FKe_jzE.js";import{F as p}from"./Flex-BZeZeGQa.js";import{L as u}from"./Link-BRL4a9Da.js";import"./preload-helper-PPVm8Dsz.js";import"./index-CZvxqxY-.js";import"./BUIProvider-bcdAyDkx.js";import"./Checkbox-K-cE8bHr.js";import"./utils-FgNK-sm7.js";import"./useObjectRef-FSePOMhg.js";import"./FieldError-Dz1nxYLj.js";import"./Text-CI3B43TC.js";import"./Hidden-GK-Rjt_t.js";import"./useFocusRing-TBIsaLVv.js";import"./Form-CTHDs5z1.js";import"./useFormValidation-BxEH0CKc.js";import"./Label-Ctqo5m3A.js";import"./useField-CYgnpRXP.js";import"./useLabel-DdQ5fd5f.js";import"./useLabels-QXAi95_M.js";import"./useToggle-CtKw04B0.js";import"./useFormReset-BnP59B3r.js";import"./usePress-CRR8KUrm.js";import"./textSelection-E3H70AVl.js";import"./getMetaValue-Bwz7Cfv8.js";import"./useSlot-COvNwO59.js";import"./useToggleState-CQqSga_r.js";import"./useControlledState-CV0D2RHG.js";import"./useHover-D7PZX99R.js";import"./VisuallyHidden-qp02tHbM.js";import"./index-Sc6YPwut.js";import"./useLink-BfG7itBK.js";import"./getNodeText-DyOaWIjn.js";import"./BUIRoutingProvider-BiA2ICQv.js";const c=m.meta({title:"Backstage UI/Checkbox",component:r}),t=c.story({args:{children:"Accept terms and conditions"}}),i=t.extend({args:{isSelected:!0}}),n=c.story({args:{children:"Select all",isIndeterminate:!0}}),s=t.extend({args:{children:e.jsxs(e.Fragment,{children:["I agree to receive future communication from Spotify. You may unsubscribe from these communications at any time. Please review our"," ",e.jsx(u,{href:"#",children:"Privacy Policy"})]})},decorators:[d=>e.jsx(l,{children:e.jsx(d,{})})]}),o=t.extend({args:{isInvalid:!0}}),a=c.story({...t.input,render:()=>e.jsxs(p,{direction:"column",gap:"2",children:[e.jsx(r,{children:"Unchecked"}),e.jsx(r,{isSelected:!0,children:"Checked"}),e.jsx(r,{isIndeterminate:!0,children:"Indeterminate"}),e.jsx(r,{isDisabled:!0,children:"Disabled"}),e.jsx(r,{isSelected:!0,isDisabled:!0,children:"Checked & Disabled"}),e.jsx(r,{isIndeterminate:!0,isDisabled:!0,children:"Indeterminate & Disabled"}),e.jsx(r,{isInvalid:!0,children:"Invalid"}),e.jsx(r,{isInvalid:!0,isSelected:!0,children:"Invalid & Checked"}),e.jsx(r,{isInvalid:!0,isIndeterminate:!0,children:"Invalid & Indeterminate"})]})});t.input.parameters={...t.input.parameters,docs:{...t.input.parameters?.docs,source:{originalSource:`meta.story({
  args: {
    children: 'Accept terms and conditions'
  }
})`,...t.input.parameters?.docs?.source}}};i.parameters={...i.parameters,docs:{...i.parameters?.docs,source:{originalSource:`Default.extend({
  args: {
    isSelected: true
  }
})`,...i.parameters?.docs?.source}}};n.input.parameters={...n.input.parameters,docs:{...n.input.parameters?.docs,source:{originalSource:`meta.story({
  args: {
    children: 'Select all',
    isIndeterminate: true
  }
})`,...n.input.parameters?.docs?.source}}};s.parameters={...s.parameters,docs:{...s.parameters?.docs,source:{originalSource:`Default.extend({
  args: {
    children: <>
        I agree to receive future communication from Spotify. You may
        unsubscribe from these communications at any time. Please review our{' '}
        <Link href="#">Privacy Policy</Link>
      </>
  },
  decorators: [Story => <TestRouter>
        <Story />
      </TestRouter>]
})`,...s.parameters?.docs?.source}}};o.parameters={...o.parameters,docs:{...o.parameters?.docs,source:{originalSource:`Default.extend({
  args: {
    isInvalid: true
  }
})`,...o.parameters?.docs?.source}}};a.input.parameters={...a.input.parameters,docs:{...a.input.parameters?.docs,source:{originalSource:`meta.story({
  ...Default.input,
  render: () => <Flex direction="column" gap="2">
      <Checkbox>Unchecked</Checkbox>
      <Checkbox isSelected>Checked</Checkbox>
      <Checkbox isIndeterminate>Indeterminate</Checkbox>
      <Checkbox isDisabled>Disabled</Checkbox>
      <Checkbox isSelected isDisabled>
        Checked & Disabled
      </Checkbox>
      <Checkbox isIndeterminate isDisabled>
        Indeterminate & Disabled
      </Checkbox>
      <Checkbox isInvalid>Invalid</Checkbox>
      <Checkbox isInvalid isSelected>
        Invalid & Checked
      </Checkbox>
      <Checkbox isInvalid isIndeterminate>
        Invalid & Indeterminate
      </Checkbox>
    </Flex>
})`,...a.input.parameters?.docs?.source}}};const N=["Default","Selected","Indeterminate","WithLongText","Invalid","AllVariants"];export{a as AllVariants,t as Default,n as Indeterminate,o as Invalid,i as Selected,s as WithLongText,N as __namedExportsOrder};
