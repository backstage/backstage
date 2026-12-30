import{aE as x,r as b,aF as f,j as e,p as P}from"./iframe-C9QcaO5d.js";import{T as y}from"./TestRouter-DYm_YGeZ.js";import{P as l}from"./PluginHeader-BlVhdoV-.js";import{C as p}from"./Container-DuZfOix5.js";import{T as t}from"./Text-gTwx7UKQ.js";import{B as j}from"./BUIProvider-BrQ_Ctk8.js";import"./preload-helper-PPVm8Dsz.js";import"./index-D7fci6R7.js";import"./index-Df90B6oG.js";import"./utils-J1hCKG7X.js";import"./useObjectRef-GvX-OEme.js";import"./useCollection-BN-Ygsru.js";import"./CollectionBuilder-CKY1-57B.js";import"./filterDOMProps-Dbv_j07o.js";import"./openLink-zq1wqsa6.js";import"./Hidden-Df02jfjO.js";import"./keyboard-DBtMuoG1.js";import"./getMetaValue-wVLxFFO5.js";import"./FocusScope-CCp_QrmE.js";import"./useEvent-BXbyuqkQ.js";import"./useFocusRing-cbLXyo-J.js";import"./I18nProvider-DOsbEO_j.js";import"./usePress-nj3VaQMO.js";import"./textSelection-teSazwNH.js";import"./useControlledState-CTfKET7W.js";import"./Link-DlJS-Y5m.js";import"./useLink-CH3zoJnP.js";import"./useHover-Dg0OfThU.js";import"./useLocalizedStringFormatter-CuiHI18V.js";import"./Button-DfbCTugn.js";import"./Label-DwXWbOYq.js";import"./useLabel-BL9iOcGJ.js";import"./useLabels-CqidSK5T.js";import"./number-CIqYPJTv.js";import"./useButton-ShLGvW1K.js";import"./Menu-DG-MR-Ri.js";import"./Autocomplete-D-3jkDfm.js";import"./useLoadMoreSentinel-CAkzQE9I.js";import"./Input-C7HSCLWb.js";import"./ListBox-cCDireDW.js";import"./SelectionIndicator-CDN6bpKm.js";import"./Separator-CCForbMA.js";import"./Text-C6gSpqkf.js";import"./useListState-CCodwslq.js";import"./Dialog-CG5MxWHO.js";import"./Heading-dTOw48Dx.js";import"./useOverlayTriggerState-Dsw7MKWB.js";import"./VisuallyHidden-Doy_bHyz.js";import"./animation-DErn53Pe.js";import"./SearchField-C4ATqUvv.js";import"./FieldError-CTBcPGdx.js";import"./Form-CHX1tRd9.js";import"./useFormValidation-quUlGsbm.js";import"./useTextField-nA9REry9.js";import"./useField-Ctho9lXy.js";import"./useFormReset-BYAfe3BS.js";import"./Virtualizer-B3aMfkKG.js";import"./useFilter-CtWMnGQ4.js";import"./getNodeText-BD5-ORfj.js";import"./BUIRoutingProvider-D1TotyDa.js";import"./Link-MxhQIN3v.js";import"./Tooltip-CzqNsP2V.js";import"./useTooltipTriggerState-BMHVBYHb.js";import"./VisuallyHidden-DoipBV6K.js";import"./Tabs-D40RbMOt.js";import"./useHasTabbableChild-lYxEkT6R.js";const w={"bui-FullPage":"_bui-FullPage_caxn1_20"},T=x()({styles:w,classNames:{root:"bui-FullPage"},propDefs:{className:{}}}),r=b.forwardRef((i,n)=>{const{ownProps:h,restProps:d}=f(T,i),{classes:g}=h;return e.jsx("main",{ref:n,className:g.root,...d})});r.__docgenInfo={description:`A component that fills the remaining viewport height below the Header.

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
