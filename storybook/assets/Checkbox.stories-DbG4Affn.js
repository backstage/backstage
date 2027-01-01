import{j as e,p as m}from"./iframe-CHr1Mr1f.js";import{T as l}from"./TestRouter-DxTytmgX.js";import{C as r}from"./Checkbox-C1sOiLaY.js";import{F as p}from"./Flex-C9UR1c1L.js";import{L as u}from"./Link-DBzs-4DY.js";import"./preload-helper-PPVm8Dsz.js";import"./index-BiPFgPXy.js";import"./BUIProvider-Cepht2Xn.js";import"./Checkbox-Bd1i3kVN.js";import"./utils-BQYiFMzT.js";import"./useObjectRef-Bwaql2A-.js";import"./FieldError-t0TmtS0K.js";import"./Text-BkIwty03.js";import"./Hidden-FmCdvfs2.js";import"./filterDOMProps-DBDzakSp.js";import"./openLink-CVvHQPVr.js";import"./Form-DXQVxY_N.js";import"./useFormValidation-BTEFhE1X.js";import"./useFocusRing-BEkBZy44.js";import"./Label-CsfiQ6Mu.js";import"./useField-CFsNGivn.js";import"./useLabel-DT-iQ2A7.js";import"./useLabels-B69CyS5u.js";import"./useToggle-D_Ow8N1H.js";import"./useFormReset-zzFoRd2l.js";import"./usePress-Bb4jHhEZ.js";import"./textSelection-BF-nAtVR.js";import"./getMetaValue-BHwnTTcn.js";import"./useSlot-B1RU2xg5.js";import"./useToggleState-DLw6ilPg.js";import"./useControlledState-Bsrldiy7.js";import"./useHover-CXN9QW42.js";import"./VisuallyHidden-CFlQHeHa.js";import"./index-DT31fbvd.js";import"./useLink-SM2Fu5ye.js";import"./getNodeText-DtyjiGbz.js";import"./BUIRoutingProvider-B0fWUCkI.js";const c=m.meta({title:"Backstage UI/Checkbox",component:r}),t=c.story({args:{children:"Accept terms and conditions"}}),i=t.extend({args:{isSelected:!0}}),n=c.story({args:{children:"Select all",isIndeterminate:!0}}),s=t.extend({args:{children:e.jsxs(e.Fragment,{children:["I agree to receive future communication from Spotify. You may unsubscribe from these communications at any time. Please review our"," ",e.jsx(u,{href:"#",children:"Privacy Policy"})]})},decorators:[d=>e.jsx(l,{children:e.jsx(d,{})})]}),o=t.extend({args:{isInvalid:!0}}),a=c.story({...t.input,render:()=>e.jsxs(p,{direction:"column",gap:"2",children:[e.jsx(r,{children:"Unchecked"}),e.jsx(r,{isSelected:!0,children:"Checked"}),e.jsx(r,{isIndeterminate:!0,children:"Indeterminate"}),e.jsx(r,{isDisabled:!0,children:"Disabled"}),e.jsx(r,{isSelected:!0,isDisabled:!0,children:"Checked & Disabled"}),e.jsx(r,{isIndeterminate:!0,isDisabled:!0,children:"Indeterminate & Disabled"}),e.jsx(r,{isInvalid:!0,children:"Invalid"}),e.jsx(r,{isInvalid:!0,isSelected:!0,children:"Invalid & Checked"}),e.jsx(r,{isInvalid:!0,isIndeterminate:!0,children:"Invalid & Indeterminate"})]})});t.input.parameters={...t.input.parameters,docs:{...t.input.parameters?.docs,source:{originalSource:`meta.story({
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
