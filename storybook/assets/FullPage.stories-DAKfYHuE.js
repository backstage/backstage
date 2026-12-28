import{aE as x,r as b,aF as f,j as e,p as P}from"./iframe-Cwfxd84X.js";import{T as y}from"./TestRouter-C7Q0bota.js";import{P as l}from"./PluginHeader-I6EcfTLk.js";import{C as p}from"./Container-RtACqVtZ.js";import{T as t}from"./Text-DEKFOm4c.js";import{B as j}from"./BUIProvider-B-LVQRdr.js";import"./preload-helper-PPVm8Dsz.js";import"./index-BCaTiDMj.js";import"./index-BKyn4E7X.js";import"./utils--IbwqUh5.js";import"./useObjectRef-wLxJ2QXz.js";import"./useCollection-BrsR4qJU.js";import"./CollectionBuilder-FQYItfpx.js";import"./filterDOMProps-SqVBlljH.js";import"./openLink-obHgafK9.js";import"./Hidden-iRYWaPAD.js";import"./keyboard-BwU5vcMZ.js";import"./getMetaValue-Ct4QwshI.js";import"./FocusScope-CNmxVoRm.js";import"./useEvent-BlEDANHD.js";import"./useFocusRing-ct1I2PsY.js";import"./I18nProvider-Cduov8vt.js";import"./usePress-DZmoTjM5.js";import"./textSelection-BOr35R6k.js";import"./useControlledState-RoRNj7bX.js";import"./Link-CCt5xEhl.js";import"./useLink-2VpcgX-V.js";import"./useHover-F-Zqyvov.js";import"./useLocalizedStringFormatter-C1CL9Wk2.js";import"./Button-BJbeLPXM.js";import"./Label-D9bWv_1J.js";import"./useLabel-CJ4begaz.js";import"./useLabels-BLdhqOvE.js";import"./number-Tu81gHvr.js";import"./useButton-BUyGh08D.js";import"./Menu-DrXR7UEV.js";import"./Autocomplete-DqO2nQ0O.js";import"./useLoadMoreSentinel-Dltu6BCV.js";import"./Input-LVIIdFq5.js";import"./ListBox-BeLJnDbU.js";import"./SelectionIndicator-BLCyu_Eu.js";import"./Separator-Bwr_A25U.js";import"./Text-BGYnJflu.js";import"./useListState-Cp2_xkmc.js";import"./Dialog-CxyZgGQ2.js";import"./Heading-DrIueYbj.js";import"./useOverlayTriggerState-CXPfc1r7.js";import"./VisuallyHidden-CxPx5nvn.js";import"./animation-Cdt7aqR1.js";import"./SearchField-CIqrAR12.js";import"./FieldError-om5yaKmb.js";import"./Form-C0SSutFR.js";import"./useFormValidation-BF_FL5kL.js";import"./useTextField-K72aLM5z.js";import"./useField-CMrRMUKV.js";import"./useFormReset-DTe8unGZ.js";import"./Virtualizer-g1RTQK6p.js";import"./useFilter-CYgVICQH.js";import"./getNodeText-Bqje77nT.js";import"./BUIRoutingProvider-CzWQr7Oa.js";import"./Link-C6r0XLj2.js";import"./Tooltip-D_Oxbhv3.js";import"./useTooltipTriggerState-BopCvH04.js";import"./VisuallyHidden-DuPphJDv.js";import"./Tabs-COaaWoIZ.js";import"./useHasTabbableChild-l3Dt1yll.js";const w={"bui-FullPage":"_bui-FullPage_caxn1_20"},T=x()({styles:w,classNames:{root:"bui-FullPage"},propDefs:{className:{}}}),r=b.forwardRef((i,n)=>{const{ownProps:h,restProps:d}=f(T,i),{classes:g}=h;return e.jsx("main",{ref:n,className:g.root,...d})});r.__docgenInfo={description:`A component that fills the remaining viewport height below the Header.

The FullPage component consumes the \`--bui-header-height\` CSS custom property
set by the Header component to calculate its height as
\`calc(100dvh - var(--bui-header-height, 0px))\`. Content inside the FullPage
scrolls independently while the Header stays visible.

@public`,methods:[],displayName:"FullPage",props:{className:{required:!1,tsType:{name:"string"},description:""}},composes:["Omit"]};const m=P.meta({title:"Backstage UI/FullPage",component:r,parameters:{layout:"fullscreen"}}),c=i=>e.jsx(y,{children:e.jsx(j,{children:e.jsx(i,{})})}),F=[{id:"overview",label:"Overview",href:"/overview"},{id:"checks",label:"Checks",href:"/checks"},{id:"tracks",label:"Tracks",href:"/tracks"},{id:"campaigns",label:"Campaigns",href:"/campaigns"}],u=Array.from({length:20},(i,n)=>e.jsx(t,{as:"p",children:"Lorem ipsum dolor sit amet consectetur adipisicing elit. Quisquam, quos. Pellentesque habitant morbi tristique senectus et netus et malesuada fames ac turpis egestas. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua."},n)),o=m.story({decorators:[c],render:()=>e.jsxs(e.Fragment,{children:[e.jsx(l,{title:"My Plugin"}),e.jsx(r,{style:{backgroundColor:"#c3f0ff"},children:e.jsx(p,{children:e.jsx(t,{as:"p",children:"This content fills the remaining viewport height below the Header."})})})]})}),a=m.story({decorators:[c],render:()=>e.jsxs(e.Fragment,{children:[e.jsx(l,{title:"My Plugin"}),e.jsx(r,{children:e.jsxs(p,{children:[e.jsx(t,{as:"h2",variant:"title-medium",children:"Scrollable Content"}),e.jsx(t,{as:"p",children:"The content below scrolls independently while the Header stays pinned at the top."}),u]})})]})}),s=m.story({decorators:[c],render:()=>e.jsxs(e.Fragment,{children:[e.jsx(l,{title:"My Plugin",tabs:F}),e.jsx(r,{children:e.jsxs(p,{children:[e.jsx(t,{as:"p",children:"The FullPage height adjusts automatically when the Header includes tabs, thanks to the ResizeObserver measuring the Header's actual height."}),u]})})]})});o.input.parameters={...o.input.parameters,docs:{...o.input.parameters?.docs,source:{originalSource:`meta.story({
  decorators: [withRouter],
  render: () => <>
      <PluginHeader title="My Plugin" />
      <FullPage style={{
      backgroundColor: '#c3f0ff'
    }}>
        <Container>
          <Text as="p">
            This content fills the remaining viewport height below the Header.
          </Text>
        </Container>
      </FullPage>
    </>
})`,...o.input.parameters?.docs?.source}}};a.input.parameters={...a.input.parameters,docs:{...a.input.parameters?.docs,source:{originalSource:`meta.story({
  decorators: [withRouter],
  render: () => <>
      <PluginHeader title="My Plugin" />
      <FullPage>
        <Container>
          <Text as="h2" variant="title-medium">
            Scrollable Content
          </Text>
          <Text as="p">
            The content below scrolls independently while the Header stays
            pinned at the top.
          </Text>
          {paragraphs}
        </Container>
      </FullPage>
    </>
})`,...a.input.parameters?.docs?.source}}};s.input.parameters={...s.input.parameters,docs:{...s.input.parameters?.docs,source:{originalSource:`meta.story({
  decorators: [withRouter],
  render: () => <>
      <PluginHeader title="My Plugin" tabs={tabs} />
      <FullPage>
        <Container>
          <Text as="p">
            The FullPage height adjusts automatically when the Header includes
            tabs, thanks to the ResizeObserver measuring the Header's actual
            height.
          </Text>
          {paragraphs}
        </Container>
      </FullPage>
    </>
})`,...s.input.parameters?.docs?.source}}};const Ee=["Default","WithScrollableContent","WithTabs"];export{o as Default,a as WithScrollableContent,s as WithTabs,Ee as __namedExportsOrder};
