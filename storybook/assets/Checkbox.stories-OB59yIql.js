import{j as e,p as m}from"./iframe-CRjrwID-.js";import{T as l}from"./TestRouter-C4t7lP3h.js";import{C as r}from"./Checkbox-C9xSAW7w.js";import{F as p}from"./Flex-B7h6rkka.js";import{L as u}from"./Link-Bp2pbOhL.js";import"./preload-helper-PPVm8Dsz.js";import"./index-C34_sPrG.js";import"./BUIProvider-GKGmxR_w.js";import"./Checkbox-BZy9jL58.js";import"./utils-DmQ-QJ-d.js";import"./useObjectRef-DbrC0llN.js";import"./FieldError-BJimYw_c.js";import"./Text-DIc11uZc.js";import"./Hidden-6xcQ2Fas.js";import"./filterDOMProps-CN8wdF8k.js";import"./openLink-C3dJP0L_.js";import"./Form-Bcddjqbw.js";import"./useFormValidation-DUNMjiiM.js";import"./useFocusRing-NMPcwY3b.js";import"./Label-B7Ys711R.js";import"./useField-DX9HNayf.js";import"./useLabel-Cilm6wZy.js";import"./useLabels-BTASKy6R.js";import"./useToggle-Dv3ovQ1s.js";import"./useFormReset-D6XNO2yS.js";import"./usePress-B6xFr61S.js";import"./textSelection-D9Bt0O0c.js";import"./getMetaValue-BxwAhwpS.js";import"./useSlot-C0lUEf-q.js";import"./useToggleState-B0e1vMZk.js";import"./useControlledState-DYeQ9Pdm.js";import"./useHover-CrD7AjFm.js";import"./VisuallyHidden-CudZ6Z7h.js";import"./index-CX9abcNl.js";import"./useLink-BjQB_390.js";import"./getNodeText-6e35eyWO.js";import"./BUIRoutingProvider-CJXv1IHT.js";const c=m.meta({title:"Backstage UI/Checkbox",component:r}),t=c.story({args:{children:"Accept terms and conditions"}}),i=t.extend({args:{isSelected:!0}}),n=c.story({args:{children:"Select all",isIndeterminate:!0}}),s=t.extend({args:{children:e.jsxs(e.Fragment,{children:["I agree to receive future communication from Spotify. You may unsubscribe from these communications at any time. Please review our"," ",e.jsx(u,{href:"#",children:"Privacy Policy"})]})},decorators:[d=>e.jsx(l,{children:e.jsx(d,{})})]}),o=t.extend({args:{isInvalid:!0}}),a=c.story({...t.input,render:()=>e.jsxs(p,{direction:"column",gap:"2",children:[e.jsx(r,{children:"Unchecked"}),e.jsx(r,{isSelected:!0,children:"Checked"}),e.jsx(r,{isIndeterminate:!0,children:"Indeterminate"}),e.jsx(r,{isDisabled:!0,children:"Disabled"}),e.jsx(r,{isSelected:!0,isDisabled:!0,children:"Checked & Disabled"}),e.jsx(r,{isIndeterminate:!0,isDisabled:!0,children:"Indeterminate & Disabled"}),e.jsx(r,{isInvalid:!0,children:"Invalid"}),e.jsx(r,{isInvalid:!0,isSelected:!0,children:"Invalid & Checked"}),e.jsx(r,{isInvalid:!0,isIndeterminate:!0,children:"Invalid & Indeterminate"})]})});t.input.parameters={...t.input.parameters,docs:{...t.input.parameters?.docs,source:{originalSource:`meta.story({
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
