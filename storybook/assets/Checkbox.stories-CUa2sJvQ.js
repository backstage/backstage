import{j as e,p as m}from"./iframe-BNlXRYEK.js";import{T as l}from"./TestRouter-CRCLDPGa.js";import{C as r}from"./Checkbox-Db5_gi4C.js";import{F as p}from"./Flex-_T2H1Ivz.js";import{L as u}from"./Link-ClWkU-sC.js";import"./preload-helper-PPVm8Dsz.js";import"./index-BV-7PmTv.js";import"./BUIProvider-e9feyfW7.js";import"./Checkbox-DHtl43Aq.js";import"./utils-BOTVp6ol.js";import"./useObjectRef-DbuQ1aef.js";import"./FieldError-CCuDrX4O.js";import"./Text-Dy6h6amc.js";import"./Hidden-35ClmOsw.js";import"./filterDOMProps-B5pX-HQm.js";import"./openLink-AYZy-tfI.js";import"./Form-Bm-satSB.js";import"./useFormValidation-BrMqOWF3.js";import"./useFocusRing-B4X02W1m.js";import"./Label-BNXZUxdo.js";import"./useField-Cxc0kSbm.js";import"./useLabel-Bi-1mg_K.js";import"./useLabels-D8N7RPXj.js";import"./useToggle-fBAd8FkP.js";import"./useFormReset-Bo6PL0u5.js";import"./usePress-BTvEK9jY.js";import"./textSelection-FgOZP2xL.js";import"./getMetaValue-gTVstFQa.js";import"./useSlot-CpQCZt1R.js";import"./useToggleState-1rnmW26h.js";import"./useControlledState-J0ffX50J.js";import"./useHover-BSW-c3fk.js";import"./VisuallyHidden-BJH1ukzI.js";import"./index-CTeXAkpX.js";import"./useLink-DQGoVzWM.js";import"./getNodeText-JTHNvCK3.js";import"./BUIRoutingProvider-5mQ04luK.js";const c=m.meta({title:"Backstage UI/Checkbox",component:r}),t=c.story({args:{children:"Accept terms and conditions"}}),i=t.extend({args:{isSelected:!0}}),n=c.story({args:{children:"Select all",isIndeterminate:!0}}),s=t.extend({args:{children:e.jsxs(e.Fragment,{children:["I agree to receive future communication from Spotify. You may unsubscribe from these communications at any time. Please review our"," ",e.jsx(u,{href:"#",children:"Privacy Policy"})]})},decorators:[d=>e.jsx(l,{children:e.jsx(d,{})})]}),o=t.extend({args:{isInvalid:!0}}),a=c.story({...t.input,render:()=>e.jsxs(p,{direction:"column",gap:"2",children:[e.jsx(r,{children:"Unchecked"}),e.jsx(r,{isSelected:!0,children:"Checked"}),e.jsx(r,{isIndeterminate:!0,children:"Indeterminate"}),e.jsx(r,{isDisabled:!0,children:"Disabled"}),e.jsx(r,{isSelected:!0,isDisabled:!0,children:"Checked & Disabled"}),e.jsx(r,{isIndeterminate:!0,isDisabled:!0,children:"Indeterminate & Disabled"}),e.jsx(r,{isInvalid:!0,children:"Invalid"}),e.jsx(r,{isInvalid:!0,isSelected:!0,children:"Invalid & Checked"}),e.jsx(r,{isInvalid:!0,isIndeterminate:!0,children:"Invalid & Indeterminate"})]})});t.input.parameters={...t.input.parameters,docs:{...t.input.parameters?.docs,source:{originalSource:`meta.story({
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
})`,...a.input.parameters?.docs?.source}}};const X=["Default","Selected","Indeterminate","WithLongText","Invalid","AllVariants"];export{a as AllVariants,t as Default,n as Indeterminate,o as Invalid,i as Selected,s as WithLongText,X as __namedExportsOrder};
