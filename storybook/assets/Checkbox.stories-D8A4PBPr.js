import{j as e,p as m}from"./iframe-D_DdQ-Pr.js";import{T as l}from"./TestRouter-DWh6-ltq.js";import{C as r}from"./Checkbox-KZNUmcBX.js";import{F as p}from"./Flex-DRzPqq_V.js";import{L as u}from"./Link-BULu57Bu.js";import"./preload-helper-PPVm8Dsz.js";import"./index-DSy8NTW0.js";import"./BUIProvider-lwDKrzWS.js";import"./Checkbox-DM4o305H.js";import"./utils-BMKRX00a.js";import"./useObjectRef-CNuQfHH9.js";import"./FieldError-6pOfN1Y4.js";import"./Text-SVa9oDG4.js";import"./Hidden-BHujS8Kb.js";import"./useFocusRing-BihVy0GW.js";import"./Form-BCQl58BK.js";import"./useFormValidation-DAil5Fdg.js";import"./Label-KB4_Joi_.js";import"./useField-CezTF2-I.js";import"./useLabel-CVrJsnoU.js";import"./useLabels-CKbGNRe4.js";import"./useToggle-D_IqKZs9.js";import"./useFormReset-Cqzv0uXX.js";import"./usePress-AR6hBwjL.js";import"./textSelection-BlZwlp1w.js";import"./getMetaValue-CEUpHiok.js";import"./useSlot-BkjYz17p.js";import"./useToggleState-BhYwInuj.js";import"./useControlledState-DOQYsutZ.js";import"./useHover-mF-a0KQE.js";import"./VisuallyHidden-Kp9HSfUG.js";import"./index-D9SZbuyE.js";import"./useLink-DfMN5d_F.js";import"./getNodeText-sR4PYQnE.js";import"./BUIRoutingProvider-Bv3h8emw.js";const c=m.meta({title:"Backstage UI/Checkbox",component:r}),t=c.story({args:{children:"Accept terms and conditions"}}),i=t.extend({args:{isSelected:!0}}),n=c.story({args:{children:"Select all",isIndeterminate:!0}}),s=t.extend({args:{children:e.jsxs(e.Fragment,{children:["I agree to receive future communication from Spotify. You may unsubscribe from these communications at any time. Please review our"," ",e.jsx(u,{href:"#",children:"Privacy Policy"})]})},decorators:[d=>e.jsx(l,{children:e.jsx(d,{})})]}),o=t.extend({args:{isInvalid:!0}}),a=c.story({...t.input,render:()=>e.jsxs(p,{direction:"column",gap:"2",children:[e.jsx(r,{children:"Unchecked"}),e.jsx(r,{isSelected:!0,children:"Checked"}),e.jsx(r,{isIndeterminate:!0,children:"Indeterminate"}),e.jsx(r,{isDisabled:!0,children:"Disabled"}),e.jsx(r,{isSelected:!0,isDisabled:!0,children:"Checked & Disabled"}),e.jsx(r,{isIndeterminate:!0,isDisabled:!0,children:"Indeterminate & Disabled"}),e.jsx(r,{isInvalid:!0,children:"Invalid"}),e.jsx(r,{isInvalid:!0,isSelected:!0,children:"Invalid & Checked"}),e.jsx(r,{isInvalid:!0,isIndeterminate:!0,children:"Invalid & Indeterminate"})]})});t.input.parameters={...t.input.parameters,docs:{...t.input.parameters?.docs,source:{originalSource:`meta.story({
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
